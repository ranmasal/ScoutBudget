# ScoutBudget

> A clean, client-side budget planner for **Scouting America** troops — built specifically for **Scoutmasters** (program budget) and **Quartermasters** (equipment budget).

**[Open ScoutBudget →](index.html)** *(No installation required — just open in your browser)*

---

## Quick Start

1. Download or clone this repository.
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari).
3. Choose your role on the welcome screen.
4. Your budget is automatically saved to your browser's local storage — close the tab and come back anytime.

---

## User Roles

### Scoutmaster — Program Budget
Manages the troop's **annual program budget**, including:

- Rank Advancement (handbooks, patches, Court of Honor)
- Merit Badges (pamphlets, sashes, counselor registration)
- Camping & Outings (summer camp, monthly campouts, high adventure)
- Awards & Recognition (Scout Spirit, Eagle ceremonies, service stars)
- Training & Youth Protection (YPT, Wood Badge, IOLS)
- Insurance & Registrations (BSA annual fees, accident insurance)
- Communications (website hosting, newsletters)

### Quartermaster — Equipment Budget
Manages the troop's **equipment and trailer budget**, including:

- Trailer & Transport (maintenance, insurance, registration)
- Cooking Gear (stoves, fuel, Dutch ovens, coolers)
- Tents & Sleeping (replacement tents, ground cloths, loaner sleeping bags)
- Tools & Maintenance (axes, shovels, rope, duct tape, repair kits)
- Safety & First Aid (troop first aid kits, fire extinguishers, bear bags)
- Lighting & Electronics (lanterns, headlamps, batteries, solar chargers)
- Flags & Ceremonial (U.S. flag, troop flag, portable flagpole)

---

## How To Use

### Adjusting Quantity
Each line item card has a **Qty** field:

1. Click inside the small **Qty** input box on the left side of the card.
2. Type any number (whole numbers or decimals like `1.5`).
3. Press **Enter** or click outside the box.
4. The **Line Total** updates automatically.

> **Tip:** There are no up/down spinner arrows — type freely without the page jumping around.

### Adjusting Unit Cost
Each line item card has a **Unit Cost ($)** field:

1. Click inside the **Unit Cost** input box on the right side of the card.
2. Type the price (e.g., `25.00` or `120.50`).
3. Press **Enter** or click outside the box.
4. The **Line Total** updates automatically.

### Adding a Line Item
1. Click the **"+ Add Line Item"** button in the toolbar.
2. Choose a **Category** from the dropdown.
3. Enter the **Item Name**.
4. Set **Quantity** and **Unit Cost**.
5. Choose a **Frequency** (once, monthly, quarterly, bi-annual, weekly).
6. Add an optional **Description** for context.
7. Click **Save Item**.

### Removing a Line Item
1. Find the card for the item you want to remove.
2. Click the **🗑️ (trash)** button in the top-right corner of the card.
3. The item is removed immediately and the category total recalculates.

### Adding a Category
1. Click the **"+ Add Category"** button in the toolbar.
2. Enter a **Category Name**.
3. Click **Save Category**.
4. The new category appears at the bottom of the budget sheet.

### Collapsing / Expanding Categories
- Click anywhere on a **category header bar** (the blue-gray bar with the category name and total) to collapse or expand it.
- The ▼ arrow rotates to show the collapsed state.

### Editing the Budget Title
- Click directly on the budget title (e.g., *"Troop Annual Budget — Scoutmaster"*).
- Type your custom title.
- Click outside or press Enter to save.

### Filling in Troop Metadata
At the top of the budget, fill in:
- **Troop Number**
- **Fiscal Year**
- **Prepared By**
- **Date**

These fields save automatically when you change them.

### Adding Notes
Scroll to the bottom of the budget and use the **Notes** text area for any additional context, assumptions, or reminders. Notes save automatically as you type.

---

## Exporting Your Budget

### Export to CSV
1. Click the **"Export CSV"** button in the toolbar.
2. A `.csv` file downloads automatically.
3. The filename includes your troop number and fiscal year (e.g., `ScoutBudget_Troop123_2025.csv`).
4. Open the CSV in Excel, Google Sheets, or any spreadsheet app.

### Print-Friendly View
1. Click the **"Print"** button in the toolbar.
2. The print dialog opens with a clean, formatted layout.
3. Toolbar buttons, delete icons, and modals are hidden for a professional printout.

---

## Starting a New Budget

1. Click **"New Budget"** in the toolbar.
2. Confirm the prompt — this clears all current data.
3. You'll return to the role selection screen to start fresh.

> **Warning:** This permanently deletes your current budget from local storage. Export your data first if you want to keep it.

---

## Data & Privacy

ScoutBudget is **100% client-side**. Your budget data:

- ✅ Is stored only in your browser's **local storage**
- ✅ Never leaves your computer
- ✅ Works offline with no internet connection
- ❌ Is **not** backed up to any server or cloud service

> **Important:** Clearing your browser cache or local storage will delete your budget. Use **Export CSV** to back up important data.

---

## File Structure

```
ScoutBudget/
├── index.html          # Main HTML shell
├── app.js              # Application logic, templates, state management
├── styles.css          # Responsive styling with Scouting America colors
└── README.md           # This file
```

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Enter` inside modal inputs | Save the current item/category |
| `Enter` inside Qty/Cost fields | Commit the value and recalculate |

---

## Tips for Best Results

1. **Use the default templates** as a starting point — they're based on typical troop expenses.
2. **Adjust quantities** for your troop size (the defaults assume ~20–25 Scouts).
3. **Set frequencies correctly** — monthly campouts (×12) make a big difference vs. one-time purchases.
4. **Add descriptions** so other leaders know what each line item covers.
5. **Export before closing** if you're on a shared computer.

---

## Technology

- Pure HTML5, CSS3, and vanilla JavaScript — no frameworks, no build step
- CSS Grid & Flexbox for responsive layout
- `localStorage` API for persistence
- Print styles for professional output

---

## License

MIT License — free to use, modify, and share with your troop.

---

*Built with 🏕️ for Scouting America leaders.*

