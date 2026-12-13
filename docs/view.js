const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(el => [el.id, el]));
const speed = {
  slow: { count: 1, delay: 550 },
  normal: { count: 1, delay: 170 },
  fast: { count: 500, delay: 16 },
};

class Viewer {
  constructor() {
    this.start = "136502478";
    this.cells = Array.from({ length: 9 }, () => {
      const tile = document.createElement("span");
      tile.className = "tile";
      ui.board.append(tile);
      return tile;
    });
    this.reset();
  }

  pause() {
    clearTimeout(this.timer);
    this.running = false;
    ui.play.textContent = "Play";
  }

  reset() {
    this.pause();
    this.search = new Search(this.start);
    this.solution = null;
    ui.tiles.value = [...this.start].join(" ");
    ui.tiles.removeAttribute("aria-invalid");
    ui.replay.hidden = true;
    ui["search-controls"].hidden = false;
    ui.play.disabled = ui.step.disabled = this.search.done;
    ui.trace.replaceChildren();
    this.draw(this.start, 0);
    ui.message.textContent = this.search.done ? "This board is unsolvable because it has an odd inversion count." : "Play or step through the search.";
  }

  draw(board, g, moved = -1) {
    this.cells.forEach((tile, index) => {
      tile.textContent = board[index] === "0" ? "" : board[index];
      tile.classList.toggle("blank", board[index] === "0");
      tile.classList.toggle("moved", index === moved);
    });
    ui.board.classList.toggle("solved", Boolean(this.solution) && board === GOAL);
    ui.board.setAttribute("aria-label", board.match(/.{3}/g).map(row =>
      [...row].map(tile => tile === "0" ? "blank" : tile).join(", ")
    ).join(". "));
    ui.total.textContent = this.search.expanded.toLocaleString();
    const h = distance(board);
    ui.g.textContent = g;
    ui.h.textContent = h;
    ui.f.textContent = g + h;
  }

  advance(count) {
    let latest;
    for (let i = 0; i < count; i++) {
      const step = this.search.step();
      if (!step) {
        if (latest) this.log(latest);
        this.finish();
        return;
      }
      latest = step;
    }
    this.log(latest);
    if (latest.board !== GOAL) this.draw(latest.board, latest.g);
    ui.total.textContent = this.search.expanded.toLocaleString();
    ui.message.textContent = this.search.length === null ?
      "Examining the next board." : "Goal found. Checking for equally short routes.";
  }

  log({ board, g, h }) {
    const item = document.createElement("li");
    item.value = this.search.expanded;
    item.textContent = `${board.match(/.{3}/g).join(" / ")} · g=${g}, h=${h}, f=${g + h}`;
    ui.trace.append(item);
    if (ui.trace.children.length > 60) ui.trace.firstElementChild.remove();
    ui.trace.scrollTop = ui.trace.scrollHeight;
  }

  finish() {
    this.pause();
    this.solution = this.search.routes();
    ui["search-controls"].hidden = true;
    ui.replay.hidden = false;
    ui.move.max = this.solution.length;
    ui.move.disabled = this.solution.length === 0;
    ui.message.textContent = this.solution.length === 0 ? "This board is already solved." :
      `Solved in ${this.solution.length} ${this.solution.length === 1 ? "move" : "moves"}.`;
    this.selectRoute(0n, this.solution.length);
  }

  selectRoute(index, move) {
    this.routeIndex = index;
    this.path = this.solution.route(index);
    ui.route.textContent = `Route ${index + 1n} of ${this.solution.total}`;
    ui.previous.disabled = index === 0n;
    ui.next.disabled = index + 1n === this.solution.total;
    const steps = this.path.map(({ move: name }, number) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = number ? `${number}. ${name}` : "Start";
      button.addEventListener("click", () => this.showMove(number));
      return button;
    });
    ui.sequence.replaceChildren(...steps);
    this.showMove(move);
  }

  showMove(number) {
    ui.move.value = number;
    const { board, move } = this.path[number];
    const moved = number ? this.path[number - 1].board.indexOf("0") : -1;
    this.draw(board, number, moved);
    ui["move-label"].textContent = number ? `Move ${number} of ${this.solution.length} · Blank moves ${move.toLowerCase()}` : "Starting board";
    [...ui.sequence.children].forEach((button, i) => button.setAttribute("aria-current", String(i === number)));
  }

  tick() {
    const { count, delay } = speed[ui.speed.value];
    this.advance(count);
    if (this.running) this.timer = setTimeout(() => this.tick(), delay);
  }
}

const viewer = new Viewer();

ui.setup.addEventListener("submit", event => {
  event.preventDefault();
  const board = ui.tiles.value.replace(/[\s,]/g, "");
  if ([...board].sort().join("") !== "012345678") {
    viewer.pause();
    ui.tiles.setAttribute("aria-invalid", "true");
    ui.message.textContent = "Enter each digit from 0 through 8 exactly once.";
    return;
  }
  viewer.start = board;
  viewer.reset();
});
ui.sample.addEventListener("click", () => {
  viewer.start = "123408765";
  viewer.reset();
});
ui.reset.addEventListener("click", () => viewer.reset());
ui.play.addEventListener("click", () => {
  if (viewer.running) {
    viewer.pause();
  } else {
    viewer.running = true;
    ui.play.textContent = "Pause";
    viewer.tick();
  }
});
ui.step.addEventListener("click", () => {
  viewer.pause();
  viewer.advance(1);
});
ui.move.addEventListener("input", () => viewer.showMove(Number(ui.move.value)));
ui.previous.addEventListener("click", () => viewer.selectRoute(viewer.routeIndex - 1n, Number(ui.move.value)));
ui.next.addEventListener("click", () => viewer.selectRoute(viewer.routeIndex + 1n, Number(ui.move.value)));
