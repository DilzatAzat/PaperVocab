//! FSRS-5 (19 default weights). Stability is measured in days at 90% retention.
use rusqlite::{params, Connection};
use serde::Serialize;

const W: [f64; 19] = [
    0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925,
    1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621,
];

#[derive(Debug, Clone, Copy)]
pub enum Rating {
    Again = 1,
    Hard,
    Good,
    Easy,
}
impl Rating {
    pub fn parse(name: &str) -> Result<Self, String> {
        match name {
            "again" | "unknown" => Ok(Self::Again),
            "hard" | "familiar" => Ok(Self::Hard),
            "good" | "known" => Ok(Self::Good),
            "easy" => Ok(Self::Easy),
            _ => Err("无效的复习选项".into()),
        }
    }
}

#[derive(Debug, Serialize, Clone)]
pub struct ReviewIntervals {
    pub again_minutes: i64,
    pub hard_minutes: i64,
    pub good_minutes: i64,
    pub easy_minutes: i64,
}

#[derive(Clone, Copy, Default)]
pub struct Memory {
    pub stability: Option<f64>,
    pub difficulty: Option<f64>,
    pub state: i64,
    pub reps: i64,
    pub lapses: i64,
}

fn initial_difficulty(g: f64) -> f64 {
    (W[4] - (W[5] * (g - 1.)).exp() + 1.).clamp(1., 10.)
}

impl Memory {
    pub fn advance(self, rating: Rating, days: i64) -> (Self, i64) {
        use Rating::*;
        let g = rating as usize;
        let (s, d) = match (self.stability, self.difficulty) {
            (Some(s), Some(d)) => {
                let r = (1. + (19. / 81.) * days.max(0) as f64 / s).powf(-0.5);
                let next = if days <= 0 {
                    s * (W[17] * (g as f64 - 3. + W[18])).exp()
                } else if matches!(rating, Again) {
                    (W[11]
                        * d.powf(-W[12])
                        * ((s + 1.).powf(W[13]) - 1.)
                        * (W[14] * (1. - r)).exp())
                    .min(s / (W[17] * W[18]).exp())
                } else {
                    let mult = match rating {
                        Hard => W[15],
                        Easy => W[16],
                        _ => 1.,
                    };
                    s * (1.
                        + W[8].exp()
                            * (11. - d)
                            * s.powf(-W[9])
                            * (W[10] * (1. - r)).exp_m1()
                            * mult)
                };
                let delta = -W[6] * (g as f64 - 3.) * (10. - d) / 9.;
                (
                    next.max(0.01),
                    (W[7] * initial_difficulty(4.) + (1. - W[7]) * (d + delta)).clamp(1., 10.),
                )
            }
            _ => (W[g - 1], initial_difficulty(g as f64)),
        };
        // Deterministic learning/relearning steps; graduated intervals use S at R=0.9.
        let (state, minutes) = match (self.state, rating) {
            (0 | 1, Again) => (1, 1),
            (0 | 1, Hard) => (1, 6),
            (0, Good) => (1, 10),
            (2 | 3, Again) => (3, 10),
            (3, Hard) => (3, 15),
            _ => (2, s.round().clamp(1., 36500.) as i64 * 1440),
        };
        (
            Self {
                stability: Some(s),
                difficulty: Some(d),
                state,
                reps: self.reps + 1,
                lapses: self.lapses + i64::from(self.state == 2 && matches!(rating, Again)),
            },
            minutes,
        )
    }

    pub fn intervals(self, days: i64) -> ReviewIntervals {
        ReviewIntervals {
            again_minutes: self.advance(Rating::Again, days).1,
            hard_minutes: self.advance(Rating::Hard, days).1,
            good_minutes: self.advance(Rating::Good, days).1,
            easy_minutes: self.advance(Rating::Easy, days).1,
        }
    }

    pub fn store(self, db: &Connection, id: i64) -> rusqlite::Result<()> {
        db.execute("UPDATE words SET fsrs_stability=?2,fsrs_difficulty=?3,fsrs_state=?4,fsrs_reps=?5,fsrs_lapses=?6 WHERE id=?1", params![id,self.stability,self.difficulty,self.state,self.reps,self.lapses])?;
        Ok(())
    }
}

// Review events are the authoritative backup. Replay in chronological order when
// merging histories (including legacy ratings), leaving existing due dates intact.
pub fn replay(db: &Connection, id: i64) -> Result<(), String> {
    let mut q=db.prepare("SELECT rating,unixepoch(reviewed_at) FROM reviews WHERE word_id=?1 ORDER BY reviewed_at,id").map_err(|e|e.to_string())?;
    let mut memory = Memory::default();
    let mut previous = None;
    let events = q
        .query_map([id], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
        .map_err(|e| e.to_string())?;
    for event in events {
        let (name, time) = event.map_err(|e| e.to_string())?;
        memory = memory
            .advance(
                Rating::parse(&name)?,
                (time - previous.unwrap_or(time)) / 86400,
            )
            .0;
        previous = Some(time);
    }
    memory.store(db, id).map_err(|e| e.to_string())
}

#[test]
fn initial_memory_and_recall_lapse() {
    let (card, minutes) = Memory::default().advance(Rating::Easy, 0);
    assert_eq!(minutes, 16 * 1440);
    assert_eq!(card.stability, Some(15.69105));
    let (failed, delay) = card.advance(Rating::Again, 16);
    assert_eq!((failed.lapses, failed.reps, delay), (1, 2, 10));
    assert!(failed.stability < card.stability);
    let intervals = card.intervals(16);
    assert!(
        intervals.easy_minutes > intervals.good_minutes
            && intervals.good_minutes > intervals.hard_minutes
    );
}
