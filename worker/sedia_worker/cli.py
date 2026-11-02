import argparse


def main(argv: list[str] | None = None) -> None:
    argparse.ArgumentParser(prog="sedia-worker", description="SEDIA worker AI").parse_args(argv)
