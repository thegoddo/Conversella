import type { PracticeId } from "./prompts";

export type Resource = { name: string; site: string; url: string; covers: string };

/**
 * Everything a report may recommend. The report's writer picks from this list
 * by id and never supplies a link. Open each page before adding it here.
 */
export const RESOURCES: Record<PracticeId, Record<string, Resource>> = {
  english: {
    tenses: {
      name: "The 12 basic English tenses",
      site: "EnglishClub",
      url: "https://www.englishclub.com/grammar/verb-tenses.php",
      covers: "past, present, future and perfect verb forms",
    },
    "tense-use": {
      name: "Introduction to verb tenses",
      site: "Purdue OWL",
      url: "https://owl.purdue.edu/owl/general_writing/grammar/verb_tenses/index.html",
      covers: "choosing the right tense, for intermediate learners",
    },
    agreement: {
      name: "Subject and verb agreement",
      site: "Purdue OWL",
      url: "https://owl.purdue.edu/owl/general_writing/grammar/subject_verb_agreement.html",
      covers: "he go / he goes, there is / there are",
    },
    articles: {
      name: "How to use articles",
      site: "Purdue OWL",
      url: "https://owl.purdue.edu/owl/general_writing/grammar/using_articles.html",
      covers: "a, an and the",
    },
    prepositions: {
      name: "Prepositions",
      site: "EnglishClub",
      url: "https://www.englishclub.com/grammar/prepositions.php",
      covers: "in, on, at, to, for and other prepositions",
    },
    nouns: {
      name: "Countable nouns",
      site: "EnglishClub",
      url: "https://www.englishclub.com/grammar/nouns-countable.php",
      covers: "plurals, countable and uncountable nouns, much and many",
    },
    questions: {
      name: "Questions",
      site: "EnglishClub",
      url: "https://www.englishclub.com/grammar/questions.php",
      covers: "forming questions and asking them back",
    },
    sentences: {
      name: "English sentences",
      site: "EnglishClub",
      url: "https://www.englishclub.com/grammar/sentence/",
      covers: "word order, clauses and building complete sentences",
    },
    conversation: {
      name: "Small talk",
      site: "EnglishClub",
      url: "https://www.englishclub.com/speaking/small-talk.php",
      covers: "starting a conversation and keeping it going",
    },
    vocabulary: {
      name: "English vocabulary",
      site: "EnglishClub",
      url: "https://www.englishclub.com/vocabulary/",
      covers: "word choice and learning more words",
    },
    listening: {
      name: "6 Minute English",
      site: "BBC Learning English",
      url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
      covers: "natural conversation, fluency and everyday phrases",
    },
  },
  "us-pronunciation": {
    sounds: {
      name: "Sounds of Speech",
      site: "University of Iowa",
      url: "https://soundsofspeech.uiowa.edu/",
      covers: "how each American vowel and consonant is made in the mouth",
    },
    "sound-videos": {
      name: "American sound videos",
      site: "Rachel’s English",
      url: "https://rachelsenglish.com/video-categories/",
      covers: "the American R, TH, soft T, vowels and connected speech",
    },
    pairs: {
      name: "Minimal pairs",
      site: "EnglishClub",
      url: "https://www.englishclub.com/pronunciation/minimal-pairs.php",
      covers: "telling apart two close sounds, such as ship and sheep",
    },
    "word-stress": {
      name: "Word stress",
      site: "EnglishClub",
      url: "https://www.englishclub.com/pronunciation/word-stress.php",
      covers: "which syllable to stress",
    },
    rhythm: {
      name: "Sentence stress",
      site: "EnglishClub",
      url: "https://www.englishclub.com/pronunciation/sentence-stress.php",
      covers: "rhythm and stress across a sentence",
    },
    linking: {
      name: "Linking",
      site: "EnglishClub",
      url: "https://www.englishclub.com/pronunciation/linking.php",
      covers: "joining words together smoothly",
    },
    examples: {
      name: "YouGlish",
      site: "YouGlish",
      url: "https://youglish.com/",
      covers: "hearing a particular word said by many real speakers",
    },
  },
  interview: {
    fundamentals: {
      name: "Questions by topic",
      site: "roadmap.sh",
      url: "https://roadmap.sh/questions",
      covers: "testing yourself on the fundamentals of software and data skills",
    },
    "computer-science": {
      name: "CS50x",
      site: "Harvard University",
      url: "https://cs50.harvard.edu/x/",
      covers: "computer science basics: algorithms, data structures, memory and SQL",
    },
    web: {
      name: "Learn web development",
      site: "MDN",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
      covers: "HTML, CSS, JavaScript, HTTP and how the web works",
    },
    "system-design": {
      name: "The System Design Primer",
      site: "GitHub",
      url: "https://github.com/donnemartin/system-design-primer",
      covers: "scaling, caching, databases, trade-offs and handling failure",
    },
    "explain-architecture": {
      name: "The C4 model",
      site: "c4model.com",
      url: "https://c4model.com/",
      covers: "describing a system clearly, from the big picture down to its parts",
    },
    star: {
      name: "The STAR method, with a worksheet",
      site: "MIT Career Advising",
      url: "https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/",
      covers: "structuring answers about past experience",
    },
    "star-examples": {
      name: "STAR method examples",
      site: "The Muse",
      url: "https://www.themuse.com/advice/star-interview-method",
      covers: "example answers with actions and results",
    },
    introduction: {
      name: "How to answer “Tell me about yourself”",
      site: "The Muse",
      url: "https://www.themuse.com/advice/tell-me-about-yourself-interview-question-answer-examples",
      covers: "opening introductions",
    },
    questions: {
      name: "Common interview questions and answers",
      site: "The Muse",
      url: "https://www.themuse.com/advice/interview-questions-and-answers",
      covers: "strengths, weaknesses, motivation and other usual questions",
    },
    preparation: {
      name: "How to prepare for an interview",
      site: "Grow with Google",
      url: "https://grow.google/grow-your-career/articles/interview-tips/",
      covers: "research, practice and confidence",
    },
  },
};
