from collections import defaultdict, deque
from functools import lru_cache

GOAL = "123456780"
EXAMPLE = "136502478"
COMPARE = "123408765"
DIRECTIONS = ((-1, 0, "Up"), (0, 1, "Right"), (1, 0, "Down"), (0, -1, "Left"))
REVERSE = {"Up": "Down", "Right": "Left", "Down": "Up", "Left": "Right"}


def neighbors(board):
    blank = board.index("0")
    row, col = divmod(blank, 3)
    for dr, dc, name in DIRECTIONS:
        r, c = row + dr, col + dc
        if 0 <= r < 3 and 0 <= c < 3:
            target = 3 * r + c
            tiles = list(board)
            tiles[blank], tiles[target] = tiles[target], tiles[blank]
            yield "".join(tiles), name


def distance(board):
    total = 0
    for index, tile in enumerate(board):
        if tile != "0":
            row, col = divmod(index, 3)
            goal_row, goal_col = divmod(int(tile) - 1, 3)
            total += abs(row - goal_row) + abs(col - goal_col)
    return total


def valid(board):
    return len(board) == 9 and set(board) == set(GOAL)


def solvable(board):
    tiles = board.replace("0", "")
    inversions = sum(left > right for i, left in enumerate(tiles) for right in tiles[i + 1:])
    return inversions % 2 == 0


class Search:
    def __init__(self, start):
        self.start = start
        self.cost = {start: 0}
        self.buckets = defaultdict(deque)
        self.priority = distance(start)
        self.buckets[self.priority].append((start, 0))
        self.expanded = 0
        self.length = None
        self.done = not solvable(start)

    def step(self):
        while not self.done:
            if self.length is not None and self.priority > self.length:
                self.done = True
                return None
            bucket = self.buckets.get(self.priority)
            if not bucket:
                self.buckets.pop(self.priority, None)
                self.priority += 1
                continue
            board, moves = bucket.popleft()
            if self.cost[board] != moves:
                continue
            self.expanded += 1
            if board == GOAL:
                self.length = moves
            else:
                for neighbor, _ in neighbors(board):
                    next_cost = moves + 1
                    if next_cost < self.cost.get(neighbor, float("inf")):
                        self.cost[neighbor] = next_cost
                        self.buckets[next_cost + distance(neighbor)].append((neighbor, next_cost))
            return board, moves, self.priority - moves
        return None

    def routes(self):
        if not self.done or self.length is None:
            raise ValueError("Search must finish with a solution.")
        return Routes(self.start, self.cost)


class Routes:
    def __init__(self, start, cost):
        self.start = start
        self.length = cost[GOAL]
        self.next = defaultdict(list)
        pending = [GOAL]
        seen = {GOAL}
        for board in pending:
            for prior, direction in neighbors(board):
                if cost.get(prior) != cost[board] - 1:
                    continue
                if prior not in seen:
                    pending.append(prior)
                    seen.add(prior)
                self.next[prior].append((board, REVERSE[direction]))

        @lru_cache(maxsize=None)
        def count(board):
            if board == GOAL:
                return 1
            return sum(count(child) for child, _ in self.next[board])

        self.count = count
        self.total = count(start)

    def route(self, index):
        if not 0 <= index < self.total:
            raise IndexError("Route number is out of range.")
        board = self.start
        yield board, "Start"
        while board != GOAL:
            for child, move in self.next[board]:
                choices = self.count(child)
                if index < choices:
                    board = child
                    yield board, move
                    break
                index -= choices
