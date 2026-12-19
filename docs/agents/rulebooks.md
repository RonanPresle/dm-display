# Rulebooks

The source of every **Official** entry in `shared/` (ADR 0005). The PDFs live outside the repo, in:

```
/mnt/c/Users/Toto/Proton Drive/ronan.presle/My files/JDR/Regles/
```

| PDF                                              | Book                                                          | Language |
| ------------------------------------------------ | ------------------------------------------------------------- | -------- |
| `Genesys - Corebook (bookmarked).pdf`            | Core Rulebook                                                 | English  |
| `Genesys_Le_Jeu_de_Rôle_des_Univers_Infinis.pdf` | Core Rulebook                                                 | French   |
| `Genesys Expended-Players-Guide.pdf`             | Expanded Player's Guide                                       | English  |
| `Genesys_Royaumes_de_Terrinoth.pdf`              | Realms of Terrinoth                                           | French   |
| `Realms of Terrinoth - Lesser Evils (FR).pdf`    | Lesser Evils                                                  | French   |
| `genesys-shadow-of-the-beanstalk.pdf`            | Shadow of the Beanstalk                                       | English  |
| `Genesys - Talents Expanded v5.0.pdf`            | Fan compilation of talents (Official book `talents-expanded`) | English  |

- Copy the book's text verbatim. Where a book has no edition in a language, write that language yourself.
- Talents Expanded supplies the English text of a talent whose own book is missing in English; `source` then names the original book. Every other talent of the compilation is Official with `source: "talents-expanded"` (ADR 0005); its French is our own translation, with the French Core terminology.
- Never copy a PDF or a long extract into the repo beyond the entries themselves.
