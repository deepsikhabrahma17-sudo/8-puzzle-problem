const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(el => [el.id, el]));
const delays = { slow: 850, normal: 450, fast: 220 };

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
    ui.play.textContent = this.solution && this.moveIndex === this.solution.length ? "Replay" : "Play";
  }

  reset() {
    this.solution = null;
    this.pause();
    this.search = new Search(this.start);
    this.moveIndex = 0;
    ui.tiles.value = [...this.start].join(" ");
    ui.tiles.removeAttribute("aria-invalid");
    ui.replay.hidden = true;
    ui.play.disabled = ui.step.disabled = this.search.done;
    ui.trace.replaceChildren();
    this.draw(this.start, 0);
    ui.message.textContent = this.search.done ? "This board is unsolvable because it has an odd inversion count." :
      "Play or step through the shortest solution.";
  }

  draw(board, g, slide = null) {
    this.animation?.cancel();
    this.cells.forEach((tile, index) => {
      tile.textContent = board[index] === "0" ? "" : board[index];
      tile.classList.toggle("blank", board[index] === "0");
      tile.classList.toggle("moved", index === slide?.to);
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

    if (slide && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const tile = this.cells[slide.to];
      const source = this.cells[slide.from].getBoundingClientRect();
      const target = tile.getBoundingClientRect();
      this.animation = tile.animate([
        { transform: `translate(${source.x - target.x}px, ${source.y - target.y}px)` },
        { transform: "translate(0, 0)" },
      ], { duration: Math.min(180, delays[ui.speed.value] - 30), easing: "ease-out" });
    }
  }

  solve() {
    if (this.solution) return;
    const recent = [];
    for (let step = this.search.step(); step; step = this.search.step()) {
      recent.push({ ...step, number: this.search.expanded });
      if (recent.length > 60) recent.shift();
    }
    ui.trace.replaceChildren(...recent.map(({ board, g, h, number }) => {
      const item = document.createElement("li");
      item.value = number;
      item.textContent = `${board.match(/.{3}/g).join(" / ")} · g=${g}, h=${h}, f=${g + h}`;
      return item;
    }));

    this.solution = this.search.routes();
    ui.replay.hidden = false;
    ui.move.max = this.solution.length;
    ui.move.disabled = this.solution.length === 0;
    ui.play.disabled = this.solution.length === 0;
    this.selectRoute(0n, 0);
  }

  selectRoute(index, move) {
    this.pause();
    this.routeIndex = index;
    this.path = this.solution.route(index);
    ui.route.textContent = `Route ${index + 1n} of ${this.solution.total}`;
    ui.previous.disabled = index === 0n;
    ui.next.disabled = index + 1n === this.solution.total;
    const steps = this.path.map(({ move: name }, number) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = number ? `${number}. ${name}` : "Start";
      button.addEventListener("click", () => {
        this.pause();
        this.showMove(number);
      });
      return button;
    });
    ui.sequence.replaceChildren(...steps);
    this.showMove(move);
  }

  showMove(number, animate = false) {
    const { board, move } = this.path[number];
    const slide = animate ? { from: board.indexOf("0"), to: this.path[number - 1].board.indexOf("0") } : null;
    this.moveIndex = number;
    ui.move.value = number;
    this.draw(board, number, slide);
    const atGoal = number === this.solution.length;
    ui.step.disabled = atGoal;
    if (!this.running) ui.play.textContent = atGoal && number ? "Replay" : "Play";
    ui.message.textContent = atGoal ? (number ? `Solved in ${number} ${number === 1 ? "move" : "moves"}.` :
      "This board is already solved.") : `Shortest route: ${this.solution.length} ${this.solution.length === 1 ? "move" : "moves"}.`;
    ui["move-label"].textContent = number ? `Move ${number} of ${this.solution.length} · Blank moves ${move.toLowerCase()}` : "Starting board";
    [...ui.sequence.children].forEach((button, i) => button.setAttribute("aria-current", String(i === number)));
  }

  step() {
    this.pause();
    this.solve();
    if (this.moveIndex < this.solution.length) this.showMove(this.moveIndex + 1, true);
  }

  togglePlay() {
    if (this.running) {
      this.pause();
      return;
    }
    this.solve();
    if (!this.solution.length) return;
    if (this.moveIndex === this.solution.length) this.showMove(0);
    this.running = true;
    ui.play.textContent = "Pause";
    this.scheduleMove();
  }

  scheduleMove() {
    this.timer = setTimeout(() => {
      this.showMove(this.moveIndex + 1, true);
      if (this.moveIndex === this.solution.length) this.pause();
      else this.scheduleMove();
    }, delays[ui.speed.value]);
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
ui.play.addEventListener("click", () => viewer.togglePlay());
ui.step.addEventListener("click", () => viewer.step());
ui.move.addEventListener("input", () => {
  viewer.pause();
  viewer.showMove(Number(ui.move.value));
});
ui.previous.addEventListener("click", () => viewer.selectRoute(viewer.routeIndex - 1n, viewer.moveIndex));
ui.next.addEventListener("click", () => viewer.selectRoute(viewer.routeIndex + 1n, viewer.moveIndex));
