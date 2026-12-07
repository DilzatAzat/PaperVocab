// ZIP32, stored entries, no data descriptor. Sizes and directory offsets are checked.
pub(super) fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = !0u32;
    for &byte in bytes {
        crc ^= u32::from(byte);
        for _ in 0..8 {
            crc = (crc >> 1) ^ (0xedb88320 & 0u32.wrapping_sub(crc & 1));
        }
    }
    !crc
}

fn short(out: &mut Vec<u8>, n: u16) {
    out.extend(n.to_le_bytes());
}
fn long(out: &mut Vec<u8>, n: u32) {
    out.extend(n.to_le_bytes());
}
fn size(n: usize) -> Result<u32, String> {
    u32::try_from(n).map_err(|_| "牌组超过 ZIP32 上限".into())
}

pub(super) fn stored(entries: &[(&str, &[u8])]) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut dir = Vec::new();
    for &(name, bytes) in entries {
        let offset = size(out.len())?;
        let n = size(bytes.len())?;
        let mut header = Vec::new();
        for value in [20, 0, 0, 0, 33] {
            short(&mut header, value);
        } // version, flags, store, time, 1980-01-01
        for value in [crc32(bytes), n, n] {
            long(&mut header, value);
        }
        short(
            &mut header,
            u16::try_from(name.len()).map_err(|e| e.to_string())?,
        );
        short(&mut header, 0);
        long(&mut out, 0x04034b50);
        out.extend(&header);
        out.extend(name.as_bytes());
        out.extend(bytes);
        long(&mut dir, 0x02014b50);
        short(&mut dir, 20);
        dir.extend(header);
        for _ in 0..3 {
            short(&mut dir, 0);
        }
        long(&mut dir, 0);
        long(&mut dir, offset);
        dir.extend(name.as_bytes());
    }
    let offset = size(out.len())?;
    let length = size(dir.len())?;
    out.extend(dir);
    long(&mut out, 0x06054b50);
    let count = u16::try_from(entries.len()).map_err(|e| e.to_string())?;
    for value in [0, 0, count, count] {
        short(&mut out, value);
    }
    long(&mut out, length);
    long(&mut out, offset);
    short(&mut out, 0);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn crc_matches_reference() {
        assert_eq!(crc32(b"123456789"), 0xcbf43926);
    }
}
