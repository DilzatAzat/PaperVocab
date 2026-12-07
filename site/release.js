// Updated only after public installer assets have been downloaded and verified against SHA256SUMS.txt.
window.PAPERVOCAB_RELEASE = {
  tag_name: "v0.2.0",
  verification: {
    sha256: "9c3bdeae20438a2fd38f41d13193bfcd7e9e7cbb8a3184136c88acd04d88c0f8",
    size: 4214443,
    signatureStatus: "unsigned"
  },
  assets: [{
    name: "PaperVocab_0.2.0_x64-setup.exe",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe"
  }, {
    name: "SHA256SUMS.txt",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/SHA256SUMS.txt"
  }]
};

// Set only after both public DMGs have been downloaded and their SHA-256 verified.
window.PAPERVOCAB_MAC_RELEASE = {
  "tag_name": "v0.2.0",
  "assets": [
    {
      "name": "PaperVocab_0.2.0_aarch64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_aarch64.dmg"
    },
    {
      "name": "PaperVocab_0.2.0_x64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_x64.dmg"
    },
    {
      "name": "SHA256SUMS.txt",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/SHA256SUMS.txt"
    }
  ]
};
