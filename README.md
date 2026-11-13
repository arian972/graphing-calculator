# Graphing Calculator

A browser-based **graphing calculator** served by a lightweight **Python Flask** back end. Users can enter mathematical expressions and visualize them interactively, with no installation required beyond running the local server.

<!-- TODO: add a screenshot or GIF here. Recruiters respond strongly to visuals.
![Graphing Calculator demo](docs/demo.png) -->

## Overview

This project combines a Flask web server with a client-side front end (HTML templates, JavaScript, and CSS) to deliver an interactive tool for plotting and exploring functions.

## Key Features

<!-- TODO: Replace with what your calculator actually does. Examples to confirm or delete:
- Plots functions such as y = sin(x), y = x^2, etc.
- Supports multiple functions on one graph
- Zoom / pan controls
- Adjustable axis range
- Error handling for invalid expressions
-->

- **Interactive graphing interface:** [describe: e.g., enter an expression and see it plotted instantly]
- **[Feature 2]:** [e.g., zoom, pan, multiple graphs]
- **[Feature 3]:** [e.g., input validation, responsive layout]
- **Clean separation of concerns:** Flask handles routing and templating, while the browser handles rendering and interaction

## Tech Stack

| Layer     | Technologies                                           |
| --------- | ------------------------------------------------------ |
| Back end  | Python 3, Flask, Jinja2 templating                     |
| Front end | HTML5, CSS3, JavaScript [add plotting library if any, e.g. Chart.js, Plotly, math.js, or HTML Canvas] |

## Project Structure

```
graphing-calculator/
├── app.py          # Flask application entry point
├── templates/
│   └── index.html  # Main page template
└── static/         # Client-side assets (JavaScript, CSS)
```

## Getting Started

### Prerequisites

- Python 3.8+
- pip

### Installation

```bash
git clone https://github.com/arian-bartholovich/graphing-calculator.git
cd graphing-calculator
pip install flask
```

### Run

```bash
python app.py
```

Open `http://127.0.0.1:5000` in your browser.

## Usage

<!-- TODO: One or two sentences, e.g. "Type an expression such as sin(x) into the input field and press Plot." -->

## Possible Enhancements

- Support for parametric and polar equations
- Export graphs as images
- Docker containerization and cloud deployment
- Unit tests for expression parsing

## Author

**Arian Bartholovich**
GitHub: [@arian-bartholovich](https://github.com/arian-bartholovich)
