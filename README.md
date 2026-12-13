# 8-Puzzle: Sliding Puzzle Lab

**[Open the live 8-puzzle visualizer](https://deepsikhabrahma17-sudo.github.io/8-puzzle-problem/)**

Solve a 3 × 3 sliding puzzle using A* search, then compare every shortest route
to the goal.

| Version | Entry point | What it does |
|---|---|---|
| Terminal | [`solve.py`](solve.py) | Enter a board, inspect the search, and print a selected optimal route |
| Web visualizer | [`docs/index.html`](docs/index.html) | Play or step through any optimal route and inspect the A* search log |

## Problem Statement

The board has eight numbered tiles and one blank. A legal move swaps the
blank with the tile above, below, left, or right. The goal is to reach this
arrangement in as few moves as possible:

```text
1 2 3
4 5 6
7 8 0
```

The input uses `0` for the blank. Read the tiles left to right, top to bottom.
A board with an odd inversion count among the numbered tiles is unsolvable
for this goal.

## AI Formulation

| Component | Definition |
|---|---|
| State | The nine tiles in row order |
| Initial state | A supplied board or a built-in example |
| Actions | Swap the blank with an adjacent tile |
| Step cost | One per swap |
| Goal | Tiles 1 through 8 in order, with the blank at the bottom right |
| Heuristic | Sum of the numbered tiles' Manhattan distances from their goal squares |

## Algorithm

1. Put the start board in a bucket indexed by its A* priority, `f = g + h`.
   Here `g` is the number of moves so far and `h` is the Manhattan distance.
2. Expand boards from the lowest nonempty bucket. Each bucket serves its
   boards in insertion order. If a board has since been reached more cheaply,
   skip its old entry.
3. Record the goal's cost when it is first examined. Continue until the lowest
   priority exceeds that cost so every board on an optimal route is covered.
4. Walk backward from the goal over legal swaps that decrease the recorded
   cost by one. The resulting graph contains all shortest routes. Count those
   routes and reconstruct the selected one without storing them all.

Each swap changes the Manhattan heuristic by one, so priorities stay the same
or increase along a move. Each expanded board has at most four neighbors. The
search stores best-known costs and queued entries, and the route graph stores
only boards and moves on optimal routes.

## 1. Terminal Version

Requires Python 3.10 or newer and the standard library.

```bash
python3 solve.py
python3 solve.py 136502478
python3 solve.py --sample compare --route 2
python3 solve.py --sample compare --trace
```

The interactive prompt accepts digits with or without spaces. The output
includes the minimum move count, the number of shortest routes, and the boards
along the selected route. Directions describe how the blank moves.

## 2. Web Visualizer

Open the live link at the top of this README, or open `docs/index.html`
locally in a modern browser.

- Load your own board or choose **Two-route example**.
- **Play** computes the shortest routes, then animates one legal tile slide
  at a time. **Pause** stops playback and **Step** advances one move.
- The playback order and blank directions match the terminal output for the
  same board and route number. The goal stays on screen at the end.
- Use the slider to scrub through a route. **Previous route** and **Next route**
  keep the same move number so you can compare boards at that step.
- **Recent search steps** shows the last 60 boards examined by A*. They are
  search candidates from different branches, so successive log entries can
  differ by more than one move.

## Results

| Start board | Minimum moves | Shortest routes | Boards examined |
|---|---:|---:|---:|
| `123456780` | 0 | 1 | 1 |
| `136502478` | 8 | 1 | 13 |
| `123408765` | 6 | 2 | 12 |
| `867254301` | 31 | 40 | 21,198 |
| `123456870` | Unsolvable | 0 | 0 |

## Project Structure

```text
8-puzzle-problem/
├── solve.py
├── puzzle.py
├── docs/
│   ├── index.html
│   ├── style.css
│   ├── engine.js
│   └── view.js
└── README.md
```
