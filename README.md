# NexBoard

[Open the whiteboard](https://nexboard.vishalraghav.dev/) · [Flowchart guide](https://nexboard.vishalraghav.dev/guide.html) · [System diagram guide](https://nexboard.vishalraghav.dev/system-design.html)

Draw shapes and freehand sketches, label them, bend arrows and export a PNG. NexBoard saves the current drawing in this browser. Undo and redo history lasts until you reload. Use the keyboard button or press **?** for the shortcuts.

Draw a rectangle, ellipse or diamond and type your first word directly. Double-click to edit existing text. **Enter** saves, **Shift + Enter** adds a line and **Esc** cancels. Press **Esc** before using letter shortcuts on a newly drawn empty shape.

![NexBoard with two labeled shapes and a curved arrow](public/flowchart.png)

## Original project

The following author notes describe the first release. The later editor updates include AI-assisted contributions.

I built this project with a very specific, bold goal in mind: to prove my raw capabilities as a developer and land a **15 LPA engineering role**.

In an industry increasingly reliant on auto-generated code, I wanted to step back and do this the hard way. I am incredibly proud to say that **every single line of code in the original release was written by me, without the help of AI assistants.** From the database schemas to the UI styling, it is 100% my own problem-solving.

## What is NexBoard?
NexBoard is a 2D canvas that allows you to freely **sketch** on an infinite canvas, so you can expand as much as you need. The editor saves drawings locally. Shape hit testing identifies which object is under the pointer. I am always open to feedback to improve this project, so please reach out to me on [LinkedIn](https://www.google.com/search?q=https://www.linkedin.com/in/vishal-raghav-747a61251/).

## The Tech Stack
*   **Frontend:** React, Tailwind CSS
*   **Version Control:** Git & GitHub

## Running it Locally

```bash
# Clone the repository
git clone https://github.com/vishalraghav0290/NexBoard.git

# Navigate into the directory
cd NexBoard

# Install dependencies
npm ci

# Start the application
npm run dev

```

## Editor validation

Use Node 24. Run `npm run lint`, then `npx playwright install chromium` once and `npm test` to build and run the editor tests. Set `CHROMIUM_PATH` to use an existing Chromium executable. The tests use synthetic drawings in an isolated browser profile.

## Why I Built This

I wanted to build something substantial that genuinely reflects my deep understanding of the MERN stack. It’s one thing to know how to prompt an AI; it’s another to debug, structure, and deploy a full-stack application completely from scratch. This project is proof of the latter.

