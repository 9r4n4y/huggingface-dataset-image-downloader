# 🚀 Hugging Face Dataset Downloader

A high-performance, volume-based image dataset downloader designed to handle massive datasets from Hugging Face without crashing your browser or hitting CORS limits.

---

## 🌟 Why Use This?

Downloading large image datasets (10k+ images) directly from Hugging Face can be a nightmare:
- **Browser Crashes**: Loading thousands of images into memory at once often crashes the browser tab.
- **CORS Issues**: Many image hosts block direct browser requests, leading to "Failed to fetch" errors.
- **Network Instability**: If your connection drops, you usually have to start the entire download from scratch.

**This tool solves all of that:**
- ✅ **Volume-Based Downloading**: Splits datasets into manageable ZIP "volumes" (100 images each).
- ✅ **Resume Support**: Pick up exactly where you left off if the browser closes.
- ✅ **Built-in Proxy**: Bypasses CORS and handles retries automatically.
- ✅ **Parallel Processing**: Downloads 5 images simultaneously for a 5x speed boost.

---

## 🛠️ How It Works

1.  **Metadata Fetching**: Uses the Hugging Face Datasets Server API to fetch row metadata (image URLs).
2.  **Parallel Downloads**: Uses a concurrency-limited worker pool to fetch images via a local Express proxy.
3.  **ZIP Generation**: Images are added to a `JSZip` instance in memory.
4.  **Auto-Download**: Once a volume (100 images) is complete, it generates a `.zip` file and triggers a browser download.
5.  **Memory Management**: Revokes Object URLs and clears memory after each volume to keep the app lightweight.

---

## 📋 Requirements

- **Node.js**: Version 18.0 or higher.
- **NPM**: Version 9.0 or higher.
- **Browser**: Chrome, Firefox, or Edge (recommended for handling multiple downloads).

---

## 📥 Installation Instructions

Follow these steps for a **totally new device** setup.

### 🪟 1. Windows Setup

1.  **Install Node.js**:
    - Download the **LTS Version** from [nodejs.org](https://nodejs.org/).
    - Run the `.msi` installer and follow the prompts.
    - **Restart your computer** after installation to ensure `npm` is added to your PATH.
2.  **Install Git**:
    - Download from [git-scm.com](https://git-scm.com/).
3.  **Clone & Setup**:
    - Open **PowerShell** or **Command Prompt**.
    - Run the following commands:
      ```bash
      git clone https://github.com/9r4n4y/huggingface-dataset-image-downloader.git
      cd huggingface-dataset-image-downloader
      npm install
      ```
4.  **Run the App**:
    ```bash
    npm run dev
    ```
    - Open `http://localhost:3000` in your browser.

---

### 🐧 2. Linux Setup (Ubuntu/Debian)

1.  **Update System**:
    ```bash
    sudo apt update && sudo apt upgrade -y
    ```
2.  **Install Node.js (via NVM - Recommended)**:
    ```bash
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
    source ~/.bashrc
    nvm install 20
    ```
3.  **Clone & Setup**:
    ```bash
    git clone https://github.com/9r4n4y/huggingface-dataset-image-downloader.git
    cd huggingface-dataset-image-downloader
    npm install
    ```
4.  **Run the App**:
    ```bash
    npm run dev
    ```
    - Access via `http://localhost:3000`.

---

### 📱 3. Android Setup (via Termux)

1.  **Install Termux**: Download from [F-Droid](https://f-droid.org/en/packages/com.termux/).
2.  **Setup Storage & Packages**:
    - Open Termux and run:
      ```bash
      termux-setup-storage
      pkg update && pkg upgrade -y
      pkg install git nodejs -y
      ```
3.  **Clone & Setup**:
    ```bash
    git clone https://github.com/9r4n4y/huggingface-dataset-image-downloader.git
    cd huggingface-dataset-image-downloader
    npm install
    ```
4.  **Run the App**:
    ```bash
    npm run dev
    ```
    - Open your Android browser (Chrome) and go to `http://localhost:3000`.

---

## 🚀 How to Use

1.  **Search**: Enter a Hugging Face Dataset ID (e.g., `fashion_mnist` or `food101`).
2.  **Select Split**: Choose the split you want to download (e.g., `train`, `test`).
3.  **Resume (Optional)**: If you've already downloaded some volumes, enter the next volume number in the **"Resume from Volume"** box.
4.  **Start Download**:
    - Click **"Download Full Dataset"**.
    - A confirmation panel will appear. Click **"Download All"**.
5.  **Browser Permissions**:
    - **CRITICAL**: When the first ZIP finishes, your browser will ask: *"Allow this site to download multiple files?"*. Click **ALLOW**.
6.  **Monitor**: Watch the logs in the debug console to see the progress of each image and volume.

---

## ⚠️ Important Tips

- **Firefox Users**: Go to `Settings` -> `General` -> `Downloads` and **uncheck** "Always ask you where to save files" to avoid clicking "Save" for every single ZIP.
- **Stable Internet**: While the app has auto-retries, a stable connection is best for large datasets.
- **Storage**: Ensure you have enough disk space for the ZIP files.

---

## 📄 License

MIT License - Feel free to use and modify!

---

## 🔍 Keywords & Search Tags

`how to download hugging face dataset images` `huggingface image downloader script` `bulk download images from huggingface datasets` `huggingface dataset to png converter` `download large image datasets without crashing browser` `huggingface datasets server api image export` `export huggingface dataset to zip` `huggingface image scraper tool` `download fashion_mnist images as png` `how to save huggingface dataset rows as images` `huggingface dataset image extraction tutorial` `best tool for downloading massive huggingface image datasets` `huggingface dataset download resume support` `fix huggingface dataset download failed to fetch error` `huggingface dataset cors proxy for image download` `download 100k images from huggingface` `huggingface dataset image downloader for windows linux android` `termux huggingface dataset downloader` `nodejs huggingface image scraper` `react huggingface dataset explorer` `huggingface dataset split downloader` `download huggingface train test split images` `huggingface dataset image url to file` `convert huggingface dataset to local image folder` `huggingface dataset image batch downloader` `high speed huggingface image downloader` `huggingface dataset image download timeout fix` `huggingface dataset image download rate limit bypass` `downloading images from huggingface using javascript` `huggingface dataset image download memory error fix` `jszip huggingface dataset image export` `huggingface dataset image download automation` `how to use huggingface datasets api for image download` `huggingface dataset image download for deep learning` `prepare huggingface dataset for local training` `download images from huggingface for stable diffusion training` `huggingface dataset image downloader with progress bar` `huggingface dataset image download logs` `huggingface dataset image download retry logic` `huggingface dataset image download sequential vs parallel` `huggingface dataset image download concurrency limit` `downloading images from private huggingface datasets` `huggingface dataset image download authentication` `huggingface dataset image download token` `huggingface dataset image download headers` `huggingface dataset image download user agent` `huggingface dataset image download proxy server` `huggingface dataset image download express js` `huggingface dataset image download vite react` `huggingface dataset image download tailwind css` `huggingface dataset image download lucide react` `huggingface dataset image download framer motion` `huggingface dataset image download animation` `huggingface dataset image download responsive ui` `huggingface dataset image download mobile friendly` `huggingface dataset image download android termux guide` `huggingface dataset image download linux nvm guide` `huggingface dataset image download windows nodejs guide` `huggingface dataset image download for beginners` `huggingface dataset image download open source tool` `huggingface dataset image download github repository` `huggingface dataset image download free tool` `huggingface dataset image download no login required` `huggingface dataset image download fast and reliable` `huggingface dataset image download volume based` `huggingface dataset image download zip archive` `huggingface dataset image download multiple volumes` `huggingface dataset image download resume from volume` `huggingface dataset image download skip already downloaded` `huggingface dataset image download error handling` `huggingface dataset image download debug mode` `huggingface dataset image download console logs` `huggingface dataset image download network error fix` `huggingface dataset image download browser memory fix` `huggingface dataset image download object url revoke` `huggingface dataset image download blob storage` `huggingface dataset image download file saver` `huggingface dataset image download browser settings` `huggingface dataset image download firefox optimization` `huggingface dataset image download chrome optimization` `huggingface dataset image download edge optimization` `huggingface dataset image download safari optimization` `huggingface dataset image download mobile browser optimization` `huggingface dataset image download tablet optimization` `huggingface dataset image download desktop optimization` `huggingface dataset image download server side proxy` `huggingface dataset image download client side fetching` `huggingface dataset image download hybrid approach` `huggingface dataset image download best practices` `huggingface dataset image download 2024 2025 2026` `latest huggingface dataset image downloader` `updated huggingface dataset image downloader` `working huggingface dataset image downloader` `verified huggingface dataset image downloader` `secure huggingface dataset image downloader` `private huggingface dataset image downloader` `custom huggingface dataset image downloader` `flexible huggingface dataset image downloader` `powerful huggingface dataset image downloader` `simple huggingface dataset image downloader` `easy huggingface dataset image downloader` `quick huggingface dataset image downloader` `efficient huggingface dataset image downloader` `optimized huggingface dataset image downloader` `scalable huggingface dataset image downloader` `robust huggingface dataset image downloader` `reliable huggingface dataset image downloader` `professional huggingface dataset image downloader` `advanced huggingface dataset image downloader` `complete huggingface dataset image downloader` `full featured huggingface dataset image downloader` `all in one huggingface dataset image downloader` `huggingface dataset image downloader for data scientists` `huggingface dataset image downloader for ml engineers` `huggingface dataset image downloader for ai researchers` `huggingface dataset image downloader for students` `huggingface dataset image downloader for hobbyists` `huggingface dataset image downloader for developers` `huggingface dataset image downloader for everyone`
