# 50-50 🧾

50-50 is a clean, minimalist web application designed to eliminate the headache of splitting bills among friends. Whether it's a restaurant receipt, shared groceries, or a group trip, 50-50 ensures everyone pays exactly their fair share—calculating complex items, taxes, tips, and service charges with ease.

## 🚀 Key Features

- **Intuitive Wizard Flow:** A step-by-step UI to add people, assign items, and calculate final totals effortlessly.
- **Fair Split Logic:** Add individual items and assign them to one or multiple people. Shared items are automatically divided.
- **Item Editing:** Quickly update item names, prices, and assignments on the fly without needing to delete and start over.
- **Tax & Tip Calculators:** Automatically distribute percentage-based taxes, service charges, and tips proportionally based on what each person ordered.
- **Smart Session Recovery:** Accidentally closed the tab? 50-50 securely saves your current session locally so you never lose your progress.
- **Easy Sharing:** Generate detailed plain-text summaries to copy/paste into WhatsApp, or instantly capture the receipt as an image to share directly.
- **Local Context:** Pre-configured with Naira (₦) formatting for immediate local usability.

## 🛠 Tech Stack

- **Core:** React + Vite
- **Styling:** Vanilla CSS (Custom design system, fully responsive, print-optimized `@media` queries)
- **State Management:** React Hooks (`useState`, `useEffect`) + Browser `localStorage` API
- **Utilities:** `html2canvas` for receipt image generation

## 💻 How to Run Locally

1. **Clone the repository** (or download the source code):
   ```bash
   git clone <your-repo-url>
   cd 50-50
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   Navigate to `http://localhost:5173` (or the port provided in your terminal) to view the app!

---
*Made by OL.*
