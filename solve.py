import argparse

from puzzle import COMPARE, EXAMPLE, Search, valid


def board_view(board):
    for row in range(0, 9, 3):
        print("  " + " ".join("□" if tile == "0" else tile for tile in board[row:row + 3]))


def read_board():
    print("Enter the tiles from left to right and top to bottom. Use 0 for the blank.")
    while True:
        board = "".join(input(f"Starting board [{EXAMPLE}]: ").replace(",", " ").split()) or EXAMPLE
        if valid(board):
            return board
        print("Enter each digit from 0 through 8 exactly once.")


def main():
    parser = argparse.ArgumentParser(description="Solve the 8-puzzle and compare all shortest routes.")
    parser.add_argument("board", nargs="?", help="nine digits, with 0 for the blank")
    parser.add_argument("--sample", choices=("classic", "compare"))
    parser.add_argument("--trace", action="store_true", help="print every board examined by A*")
    parser.add_argument("--route", type=int, default=1, help="one-based optimal route number")
    args = parser.parse_args()

    if args.board and args.sample:
        parser.error("provide a board or choose a sample")
    board = args.board or {"classic": EXAMPLE, "compare": COMPARE}.get(args.sample)
    board = "".join(board.replace(",", " ").split()) if board else read_board()
    if not valid(board):
        parser.error("enter each digit from 0 through 8 exactly once")

    search = Search(board)
    if search.done:
        print("No solution exists. The numbered tiles have an odd inversion count.")
        return
    while (step := search.step()) is not None:
        current, g, h = step
        if args.trace:
            print(f"Examined {search.expanded}: g={g}, h={h}, f={g + h}")
            board_view(current)

    routes = search.routes()
    print(f"Minimum moves: {routes.length}")
    print(f"Shortest routes: {routes.total}")
    print(f"Boards examined: {search.expanded:,}")
    if not 1 <= args.route <= routes.total:
        parser.error(f"route must be between 1 and {routes.total}")
    print(f"Route {args.route} of {routes.total}")
    for i, (current, move) in enumerate(routes.route(args.route - 1)):
        print(f"\nMove {i} — {move}")
        board_view(current)


if __name__ == "__main__":
    try:
        main()
    except (EOFError, KeyboardInterrupt):
        print("\nSession ended.")
