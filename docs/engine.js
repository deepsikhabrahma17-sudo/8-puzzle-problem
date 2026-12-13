const GOAL = "123456780";
const DIRECTIONS = [[-1, 0, "Up"], [0, 1, "Right"], [1, 0, "Down"], [0, -1, "Left"]];
const REVERSE = new Map([["Up", "Down"], ["Right", "Left"], ["Down", "Up"], ["Left", "Right"]]);

function* neighbors(board) {
  const blank = board.indexOf("0");
  for (const [dr, dc, move] of DIRECTIONS) {
    const row = Math.floor(blank / 3) + dr;
    const col = blank % 3 + dc;
    if (row < 0 || row > 2 || col < 0 || col > 2) continue;
    const tile = row * 3 + col;
    const next = [...board];
    [next[blank], next[tile]] = [next[tile], next[blank]];
    yield { board: next.join(""), move };
  }
}

function distance(board) {
  let total = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === "0") continue;
    const target = Number(board[i]) - 1;
    total += Math.abs(Math.floor(i / 3) - Math.floor(target / 3)) + Math.abs(i % 3 - target % 3);
  }
  return total;
}

function solvable(board) {
  const tiles = board.replace("0", "");
  let inversions = 0;
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) inversions += Number(tiles[i] > tiles[j]);
  }
  return inversions % 2 === 0;
}

class Search {
  constructor(start) {
    this.start = start;
    this.cost = new Map([[start, 0]]);
    this.priority = distance(start);
    this.buckets = new Map([[this.priority, [{ board: start, g: 0 }]]]);
    this.offset = 0;
    this.expanded = 0;
    this.length = null;
    this.done = !solvable(start);
  }

  step() {
    while (!this.done) {
      if (this.length !== null && this.priority > this.length) {
        this.done = true;
        return null;
      }
      const bucket = this.buckets.get(this.priority);
      if (!bucket || this.offset === bucket.length) {
        this.buckets.delete(this.priority++);
        this.offset = 0;
        continue;
      }
      const { board, g } = bucket[this.offset++];
      if (this.cost.get(board) !== g) continue;
      this.expanded++;
      if (board === GOAL) {
        this.length = g;
      } else {
        for (const { board: child } of neighbors(board)) {
          if ((this.cost.get(child) ?? Infinity) <= g + 1) continue;
          this.cost.set(child, g + 1);
          const f = g + 1 + distance(child);
          if (!this.buckets.has(f)) this.buckets.set(f, []);
          this.buckets.get(f).push({ board: child, g: g + 1 });
        }
      }
      return { board, g, h: this.priority - g };
    }
    return null;
  }

  routes() {
    return new Routes(this.start, this.cost);
  }
}

class Routes {
  constructor(start, cost) {
    this.start = start;
    this.length = cost.get(GOAL);
    this.edges = new Map();
    this.counts = new Map([[GOAL, 1n]]);
    const pending = [GOAL];
    for (const board of pending) {
      for (const { board: prior, move } of neighbors(board)) {
        if (cost.get(prior) !== cost.get(board) - 1) continue;
        if (!this.edges.has(prior)) {
          this.edges.set(prior, []);
          pending.push(prior);
        }
        this.edges.get(prior).push({ board, move: REVERSE.get(move) });
      }
    }
    this.total = this.count(start);
  }

  count(board) {
    if (!this.counts.has(board)) {
      let total = 0n;
      for (const child of this.edges.get(board)) total += this.count(child.board);
      this.counts.set(board, total);
    }
    return this.counts.get(board);
  }

  route(index) {
    if (index < 0n || index >= this.total) throw new RangeError("Route number is out of range.");
    const path = [{ board: this.start, move: "Start" }];
    while (path.at(-1).board !== GOAL) {
      for (const child of this.edges.get(path.at(-1).board)) {
        const count = this.count(child.board);
        if (index < count) {
          path.push(child);
          break;
        }
        index -= count;
      }
    }
    return path;
  }
}
