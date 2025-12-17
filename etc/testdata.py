#!/usr/bin/python3

"""
This script generates HTML test data files containing zero, one, or two copies
of the strings "Kirk", "Spock", and "McCoy". The purpose of these is to test
the ranked textual search algorithm along multiple axes.
"""

import random


def toHTML(lines):
    return f"<html>{''.join(lines)}</html>\n"


def toBODY(lines):
    return f"<body>{''.join(lines)}</body>"


def toMAIN(lines, i, j, k):
    return f"<main><h1>K{i}S{j}M{k}</h1>{''.join(lines)}</main>"


def toUL(lines):
    return f"<ul>{''.join(lines)}</ul>"


def toLI(lines):
    return list(map(lambda s: f"<li>{s}</li>", lines))


def toP(lines):
    return list(map(lambda s: f"<p>{s}</p>", lines))


def generate(i, j, k):
    try:
        with open(f'note-K{i}-S{j}-M{k}.html', 'w') as file:
            file.write(
                toHTML(toBODY(toMAIN(toUL(toLI(toP(["Kirk"] * i + ["Spock"] * j + ["McCoy"] * k))), i, j, k))))

    except IOError as e:
        print(e)


for i in range(3):
    for j in range(3):
        for k in range(3):
            generate(i, j, k)
