// registry.js — the ordered list of challenges the gallery renders.
// Add a challenge = drop a file in challenges/ and add its import + array entry here.
// Order is by daily-challenge number (ascending).
import c1 from "./challenges/001-vowel-balance.js";
import c2 from "./challenges/002-base-check.js";
import c3 from "./challenges/003-fibonacci-sequence.js";
import c4 from "./challenges/004-space-jam.js";
import c5 from "./challenges/005-jbelmud-text.js";
import c6 from "./challenges/006-anagram-checker.js";
import c7 from "./challenges/007-targeted-sum.js";
import c8 from "./challenges/008-factorializer.js";
import c9 from "./challenges/009-sum-of-squares.js";
import c10 from "./challenges/010-3-strikes.js";
// oxlint-disable-next-line import/max-dependencies -- the registry's whole job is to import every challenge module (one import line per challenge)
import c11 from "./challenges/011-mile-pace.js";
import c12 from "./challenges/012-message-decoder.js";
import c13 from "./challenges/013-unnatural-prime.js";
import c14 from "./challenges/014-character-battle.js";
import c15 from "./challenges/015-camel-case.js";
import c16 from "./challenges/016-reverse-parenthesis.js";
import c17 from "./challenges/017-unorder-of-operations.js";
import c18 from "./challenges/018-second-best.js";
import c19 from "./challenges/019-candlelight.js";
import c20 from "./challenges/020-array-duplicates.js";
import c21 from "./challenges/021-hex-generator.js";
import c22 from "./challenges/022-tribonacci-sequence.js";
import c23 from "./challenges/023-rgb-to-hex.js";
import c24 from "./challenges/024-pangram.js";
import c25 from "./challenges/025-vowel-repeater.js";
import c26 from "./challenges/026-ipv4-validator.js";
import c27 from "./challenges/027-matrix-rotate.js";
import c28 from "./challenges/028-roman-numeral-parser.js";
import c29 from "./challenges/029-acronym-builder.js";
import c30 from "./challenges/030-unique-characters.js";
import c31 from "./challenges/031-array-diff.js";
import c32 from "./challenges/032-reverse-sentence.js";
import c33 from "./challenges/033-screen-time.js";
import c34 from "./challenges/034-missing-numbers.js";
import c35 from "./challenges/035-word-frequency.js";
import c36 from "./challenges/036-thermostat-adjuster.js";
import c37 from "./challenges/037-sentence-capitalizer.js";
import c38 from "./challenges/038-slug-generator.js";
import c39 from "./challenges/039-fill-the-tank.js";
import c40 from "./challenges/040-photo-storage.js";
import c41 from "./challenges/041-file-storage.js";
import c42 from "./challenges/042-video-storage.js";
import c43 from "./challenges/043-digits-vs-letters.js";
import c44 from "./challenges/044-string-mirror.js";
import c45 from "./challenges/045-perfect-square.js";
import c46 from "./challenges/046-second-largest.js";
import c47 from "./challenges/047-caught-speeding.js";
import c48 from "./challenges/048-spam-detector.js";
import c49 from "./challenges/049-csv-header-parser.js";
import c50 from "./challenges/050-longest-word.js";
import c51 from "./challenges/051-phone-number-formatter.js";
import c52 from "./challenges/052-binary-to-decimal.js";
import c53 from "./challenges/053-decimal-to-binary.js";
import c54 from "./challenges/054-password-strength.js";
import c55 from "./challenges/055-stellar-classification.js";
import c56 from "./challenges/056-exoplanet-search.js";
import c57 from "./challenges/057-phone-home.js";
import c58 from "./challenges/058-landing-spot.js";
import c59 from "./challenges/059-goldilocks-zone.js";
import c60 from "./challenges/060-moon-phase.js";
import c61 from "./challenges/061-launch-fuel.js";
import c62 from "./challenges/062-hex-to-decimal.js";
import c63 from "./challenges/063-battle-of-words.js";
import c64 from "./challenges/064-24-to-12.js";
import c65 from "./challenges/065-string-count.js";
import c66 from "./challenges/066-html-tag-stripper.js";
import c67 from "./challenges/067-email-validator.js";
import c68 from "./challenges/068-credit-card-masker.js";
import c69 from "./challenges/069-missing-socks.js";
import c70 from "./challenges/070-html-attribute-extractor.js";
import c71 from "./challenges/071-tip-calculator.js";
import c72 from "./challenges/072-thermostat-adjuster-2.js";
import c73 from "./challenges/073-speak-wisely-you-must.js";
import c74 from "./challenges/074-favorite-songs.js";
import c75 from "./challenges/075-hidden-treasure.js";
import c76 from "./challenges/076-complementary-dna.js";
import c77 from "./challenges/077-duration-formatter.js";
import c78 from "./challenges/078-integer-sequence.js";
import c79 from "./challenges/079-navigator.js";
import c80 from "./challenges/080-email-sorter.js";
import c81 from "./challenges/081-nth-prime.js";
import c82 from "./challenges/082-spooky-case.js";
import c83 from "./challenges/083-signature-validation.js";
import c84 from "./challenges/084-infected.js";
import c85 from "./challenges/085-word-counter.js";
import c86 from "./challenges/086-image-search.js";
import c87 from "./challenges/087-matrix-builder.js";
import c88 from "./challenges/088-weekday-finder.js";
import c89 from "./challenges/089-counting-cards.js";
import c90 from "./challenges/090-character-limit.js";
import c91 from "./challenges/091-word-search.js";
import c92 from "./challenges/092-extension-extractor.js";
import c93 from "./challenges/093-vowels-and-consonants.js";
import c94 from "./challenges/094-email-signature-generator.js";
import c95 from "./challenges/095-array-shift.js";
import c96 from "./challenges/096-is-it-the-weekend.js";
import c97 from "./challenges/097-gcd.js";
import c98 from "./challenges/098-rectangle-count.js";
import c99 from "./challenges/099-fingerprint-test.js";
import c100 from "./challenges/100-100-characters.js";
import c101 from "./challenges/101-markdown-heading-converter.js";
import c102 from "./challenges/102-longest-word-2.js";
import c103 from "./challenges/103-lcm.js";
import c104 from "./challenges/104-recipe-scaler.js";
import c105 from "./challenges/105-character-count.js";
import c106 from "./challenges/106-message-validator.js";
import c107 from "./challenges/107-fizzbuzz.js";
import c108 from "./challenges/108-buzzfizz.js";
import c109 from "./challenges/109-whats-my-age-again.js";
import c110 from "./challenges/110-word-guesser.js";
import c111 from "./challenges/111-ball-trajectory.js";
import c112 from "./challenges/112-ai-detector.js";
import c113 from "./challenges/113-miles-to-kilometers.js";
import c293 from "./challenges/293-best-hand.js";
import c294 from "./challenges/294-parentheses.js";
import c295 from "./challenges/295-schema-validator.js";
import c301 from "./challenges/301-last-load.js";
import c302 from "./challenges/302-jet-lagged.js";
import c303 from "./challenges/303-roommates.js";
import c304 from "./challenges/304-itinerary.js";
import c305 from "./challenges/305-idea-rankings.js";
import c306 from "./challenges/306-html-extractor.js";
import c307 from "./challenges/307-zoning-regulations.js";
import c308 from "./challenges/308-luhn.js";
import c309 from "./challenges/309-number-sort.js";
import c310 from "./challenges/310-british-to-american.js";
import c311 from "./challenges/311-spellcaster.js";
import c312 from "./challenges/312-streaming-cost.js";
import c313 from "./challenges/313-rental-cost.js";
import c314 from "./challenges/314-prime-factorization.js";
import c315 from "./challenges/315-summer-solstice.js";
import c316 from "./challenges/316-leet-speak.js";
import c317 from "./challenges/317-bmi-calculator.js";
import c318 from "./challenges/318-dna-mutations.js";
import c319 from "./challenges/319-frontmatter-parser.js";
import c320 from "./challenges/320-blood-bank.js";
import c321 from "./challenges/321-periodic-spelling.js";
import c322 from "./challenges/322-connect-three.js";
import c323 from "./challenges/323-song-mood.js";
import c324 from "./challenges/324-duplicate-char-count.js";
import c325 from "./challenges/325-lucky-number.js";
import c326 from "./challenges/326-max-profit.js";
import c327 from "./challenges/327-db-migration.js";
import c328 from "./challenges/328-kaprekar.js";
import c329 from "./challenges/329-bucket-fill.js";
import c330 from "./challenges/330-lowercase-words.js";
import c331 from "./challenges/331-nearest-multiple.js";
import c332 from "./challenges/332-issue-triage.js";
import c333 from "./challenges/333-issue-triage-2.js";
import c334 from "./challenges/334-exact-change.js";
import c335 from "./challenges/335-five-dice.js";
import c336 from "./challenges/336-horoscope-match.js";
import c337 from "./challenges/337-tally-counter.js";
import c338 from "./challenges/338-pet-age.js";
import c339 from "./challenges/339-array-chunks.js";
import c340 from "./challenges/340-pig-latin.js";
import c341 from "./challenges/341-birthday-countdown.js";
import c342 from "./challenges/342-dice-odds.js";
import c343 from "./challenges/343-elevator-stops.js";
import c344 from "./challenges/344-golden-ratio.js";
import c345 from "./challenges/345-word-blender.js";
import c346 from "./challenges/346-piggy-bank.js";
import c347 from "./challenges/347-game-theory.js";
import c348 from "./challenges/348-loan-calculator.js";
import c349 from "./challenges/349-cell-signal.js";
import c350 from "./challenges/350-letter-distance.js";
import c351 from "./challenges/351-pronic-number.js";
import c352 from "./challenges/352-contrast-rating.js";
import c353 from "./challenges/353-contrast-rating-2.js";
import c354 from "./challenges/354-contrast-rating-3.js";
import c355 from "./challenges/355-morse-code.js";
import c356 from "./challenges/356-magic-square.js";
import c357 from "./challenges/357-food-chain.js";
import c358 from "./challenges/358-emoji-translator.js";
import c359 from "./challenges/359-golf-handicap.js";
import c360 from "./challenges/360-spoken-duration.js";
import c361 from "./challenges/361-spoken-time.js";
import c362 from "./challenges/362-nonogram-validator.js";
import c363 from "./challenges/363-bucket-fill-2.js";
import c364 from "./challenges/364-between-two-buckets.js";
import c365 from "./challenges/365-bucket-fill-3.js";
import lc39 from "./challenges/039-combination-sum.js";
import { must } from "@viz/kit";

// Ordered by when each problem was first PUBLISHED (oldest first) — that is,
// by the FIRST entry in each module's `dates` array. No arithmetic off the
// challenge number. LeetCode entries carry an approximate date (#39 is from the
// 2014–15 set, so it sorts ahead of every 2026 daily).
export default [
  c1,
  c2,
  c3,
  c4,
  c5,
  c6,
  c7,
  c8,
  c9,
  c10,
  c11,
  c12,
  c13,
  c14,
  c15,
  c16,
  c17,
  c18,
  c19,
  c20,
  c21,
  c22,
  c23,
  c24,
  c25,
  c26,
  c27,
  c28,
  c29,
  c30,
  c31,
  c32,
  c33,
  c34,
  c35,
  c36,
  c37,
  c38,
  c39,
  c40,
  c41,
  c42,
  c43,
  c44,
  c45,
  c46,
  c47,
  c48,
  c49,
  c50,
  c51,
  c52,
  c53,
  c54,
  c55,
  c56,
  c57,
  c58,
  c59,
  c60,
  c61,
  c62,
  c63,
  c64,
  c65,
  c66,
  c67,
  c68,
  c69,
  c70,
  c71,
  c72,
  c73,
  c74,
  c75,
  c76,
  c77,
  c78,
  c79,
  c80,
  c81,
  c82,
  c83,
  c84,
  c85,
  c86,
  c87,
  c88,
  c89,
  c90,
  c91,
  c92,
  c93,
  c94,
  c95,
  c96,
  c97,
  c98,
  c99,
  c100,
  c101,
  c102,
  c103,
  c104,
  c105,
  c106,
  c107,
  c108,
  c109,
  c110,
  c111,
  c112,
  c113,
  c293,
  c294,
  c295,
  c301,
  c302,
  c303,
  c304,
  c305,
  c306,
  c307,
  c308,
  c309,
  c310,
  c311,
  c312,
  c313,
  c314,
  c315,
  c316,
  c317,
  c318,
  c319,
  c320,
  c321,
  c322,
  c323,
  c324,
  c325,
  c326,
  c327,
  c328,
  c329,
  c330,
  c331,
  c332,
  c333,
  c334,
  c335,
  c336,
  c337,
  c338,
  c339,
  c340,
  c341,
  c342,
  c343,
  c344,
  c345,
  c346,
  c347,
  c348,
  c349,
  c350,
  c351,
  c352,
  c353,
  c354,
  c355,
  c356,
  c357,
  c358,
  c359,
  c360,
  c361,
  c362,
  c363,
  c364,
  c365,
  lc39,
].toSorted((a, b) => must(a.dates[0]).localeCompare(must(b.dates[0])));
