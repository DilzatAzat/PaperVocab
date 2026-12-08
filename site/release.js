// Updated only after public installer assets have been downloaded and verified against SHA256SUMS.txt.
window.PAPERVOCAB_RELEASE = {
  tag_name: "v0.3.0",
  verification: {
    sha256: "a9ae8de1c61466ed636d2c5a1eacb8c41404dd4fb39a7ffe95d2b4d4fa747828",
    size: 4260768,
    signatureStatus: "unsigned"
  },
  assets: [{
    name: "PaperVocab_0.3.0_x64-setup.exe",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.3.0/PaperVocab_0.3.0_x64-setup.exe"
  }, {
    name: "SHA256SUMS.txt",
    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.3.0/SHA256SUMS.txt"
  }]
};

// Set only after both public DMGs have been downloaded and their SHA-256 verified.
window.PAPERVOCAB_MAC_RELEASE = {
  "tag_name": "v0.3.0",
  "assets": [
    {
      "name": "PaperVocab_0.3.0_aarch64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.3.0/PaperVocab_0.3.0_aarch64.dmg"
    },
    {
      "name": "PaperVocab_0.3.0_x64.dmg",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.3.0/PaperVocab_0.3.0_x64.dmg"
    },
    {
      "name": "SHA256SUMS.txt",
      "browser_download_url": "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.3.0/SHA256SUMS.txt"
    }
  ]
};
