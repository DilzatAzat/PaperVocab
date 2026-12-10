// Updated only after public installer assets have been downloaded and verified against SHA256SUMS.txt.
window.PAPERVOCAB_RELEASE = {
  tag_name: "v0.4.0",
  verification: {
    sha256: "1d7943a0cd0e1197722664260d47de2181383530c5eb109039ddac77eb327ded",
    size: 4487510,
    signatureStatus: "unsigned"
  },
  assets: [{
    name: "PaperVocab_0.4.0_x64-setup.exe",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64-setup.exe"
  }, {
    name: "SHA256SUMS.txt",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/SHA256SUMS.txt"
  }]
};

// Set only after both public DMGs have been downloaded and their SHA-256 verified.
window.PAPERVOCAB_MAC_RELEASE = {
  "tag_name": "v0.4.0",
  "assets": [
    {
      "name": "PaperVocab_0.4.0_aarch64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_aarch64.dmg"
    },
    {
      "name": "PaperVocab_0.4.0_x64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64.dmg"
    },
    {
      "name": "SHA256SUMS.txt",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/SHA256SUMS.txt"
    }
  ]
};
