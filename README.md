# u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/liuyue449-spec/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/liuyue449-spec/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Fastest Top-10 Word Frequency Sprint in Node: read a text of lowercase
words separated by whitespace and write the ten most frequent words with
their counts, highest count first, ties in ascending lexicographic order.

## How it works

`main.ts` (plain JavaScript, run by Node.js 22 as `node main.ts`) scans the
input file once as bytes. Every byte above 32 is a word byte (letters a-z)
and every byte at or below 32 is a separator (space, tab, LF, CR), per the
competition rules. Each word is hashed while scanning and counted in a
custom open-addressing hash table (parallel typed arrays) keyed by hash,
length and offset into the buffer. A slot only matches after the actual
bytes compare equal — short words by a byte loop, long words through
`Buffer.compare` — so hash collisions and the word `constructor` count
correctly, and no string is allocated per occurrence. The table grows by
doubling and rehashing at 70% load. Finally the best ten entries are kept
by insertion (most are rejected by count alone, ties resolved by byte-wise
lexicographic compare), so there is no full sort of the distinct words.
Fewer than ten distinct words writes all of them; an empty text writes an
empty file.

## Run it

```sh
MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts
```

It reads the only `.in` file in `MAKEFUN_INPUT_DIR` (fallback `/input`) and
writes `<id>.out` in `MAKEFUN_OUTPUT_DIR` (fallback `/output`), one
`word count` line per word, up to ten lines.

## License

MIT
