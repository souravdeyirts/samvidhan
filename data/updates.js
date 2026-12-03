/* Editorial notes on developments after the text edition used (1 May 2024).
   Shown above the verbatim text; the verbatim text itself is never altered. */
window.COI_UPDATES = (function () {
  const wr = {
    date: "16 April 2026",
    text: "The Constitution (One Hundred and Sixth Amendment) Act, 2023 (women's reservation) was brought into force on 16 April 2026 by gazette notification S.O. 1922(E). The official footnotes in this edition still read \"date yet to be notified\". The reserved seats themselves take effect only after delimitation based on the first census published after commencement; as of 4 December 2026 no such delimitation has taken place.",
    sources: ["https://www.livelaw.in/top-stories/centre-brings-2023-womens-reservation-law-into-force-from-april-16-while-parliament-debates-new-amendments-530608"]
  };
  // the 2026 delimitation bills (see the Amendments page, "Amendment Bills not enacted")
  const dl = {
    date: "3 December 2026",
    text: "Delimitation is under way in Parliament. In April 2026 the Constitution (131st Amendment) Bill, which would have redrawn seats on the 2011 Census and raised the Lok Sabha to up to 850 members, was defeated in the Lok Sabha (298 for, 230 against; two-thirds needed). A revised Constitution (132nd Amendment) Bill passed the Lok Sabha on 1 December and the Rajya Sabha on 3 December 2026. It would give every State 50% more Lok Sabha seats (543 to about 824) and let Assemblies grow by 50%, keep each State's share fixed on the 1971 Census until 2051, and redraw constituencies on the 2011 Census. It needs ratification by half the States and the President's assent before it changes this text.",
    sources: ["https://prsindia.org/billtrack/the-constitution-132nd-amendment-bill-2026", "https://www.livelaw.in/top-stories/delimitation-lok-sabha-passes-constitution-132nd-amendment-bill-by-363-166-560828", "https://prsindia.org/billtrack/the-constitution-131st-amendment-bill-2026"]
  };
  const wrDl = {
    date: "3 December 2026",
    text: "The pending Constitution (132nd Amendment) Bill, passed by both Houses of Parliament in December 2026, would start women's reservation after the first delimitation following its commencement, redrawn on the 2011 Census, instead of waiting for delimitation after the new census (whose population count is due in February–March 2027). It still needs ratification by half the States and the President's assent.",
    sources: ["https://prsindia.org/billtrack/the-constitution-132nd-amendment-bill-2026"]
  };
  // Kerala renamed Keralam (First Schedule)
  const keralam = {
    date: "25 August 2026",
    text: "The Kerala (Alteration of Name) Act, 2026, made under Article 3, changed the State's name in this Schedule from \"Kerala\" to \"Keralam\" with effect from 25 August 2026. The text shown here still reads \"Kerala\".",
    sources: ["https://www.onmanorama.com/news/kerala/2026/08/26/its-official-kerala-is-now-keralam-as-centre-notifies-name-change.html", "https://www.thenewsminute.com/kerala/kerala-is-now-officially-keralam-as-union-govt-notifies-name-change"]
  };
  return {
    "81": [dl], "82": [dl], "170": [dl], "330": [dl], "332": [dl],
    "Sch-First": [keralam],
    "239AA": [wr], "330A": [wr, wrDl], "332A": [wr, wrDl], "334A": [wr, wrDl]
  };
})();
