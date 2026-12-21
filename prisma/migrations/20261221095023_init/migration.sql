-- CreateTable
CREATE TABLE "Vocabulary" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "hanzi" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "toneNumbers" TEXT NOT NULL,
    "hanViet" TEXT NOT NULL,
    "meaningVi" TEXT NOT NULL,
    "hsk2Level" INTEGER,
    "hsk3Level" INTEGER,
    "partOfSpeech" TEXT NOT NULL,
    "radical" TEXT NOT NULL,
    "mnemonic" TEXT NOT NULL,
    "examplesJson" TEXT NOT NULL,
    "audioUrl" TEXT
);

-- CreateTable
CREATE TABLE "Unit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "hskLevel" INTEGER NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "vocabHanziJson" TEXT NOT NULL,
    "grammarJson" TEXT NOT NULL,
    "readingJson" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "MockExam" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "hskLevel" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "sectionsJson" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "OfficeScenario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "dialogueJson" TEXT NOT NULL,
    "keyPhrasesJson" TEXT NOT NULL,
    "roleplaySystemPrompt" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "SrsCard" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vocabId" INTEGER NOT NULL,
    "vocabHanzi" TEXT NOT NULL,
    "due" DATETIME NOT NULL,
    "stability" REAL NOT NULL,
    "difficulty" REAL NOT NULL,
    "elapsedDays" INTEGER NOT NULL,
    "scheduledDays" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "lapses" INTEGER NOT NULL,
    "state" INTEGER NOT NULL,
    "lastReview" DATETIME,
    CONSTRAINT "SrsCard_vocabId_fkey" FOREIGN KEY ("vocabId") REFERENCES "Vocabulary" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExamAttempt" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "examId" INTEGER NOT NULL,
    "examSlug" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "scoreTotal" REAL NOT NULL,
    "scoreBreakdownJson" TEXT NOT NULL,
    "userAnswersJson" TEXT NOT NULL,
    "aiFeedbackJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExamAttempt_examId_fkey" FOREIGN KEY ("examId") REFERENCES "MockExam" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MistakeNote" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sourceType" TEXT NOT NULL,
    "refKey" TEXT NOT NULL,
    "contentJson" TEXT NOT NULL,
    "noteVi" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "StudyLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dateKey" TEXT NOT NULL,
    "minutesStudied" INTEGER NOT NULL,
    "cardsReviewed" INTEGER NOT NULL,
    "unitsCompleted" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "dailyGoalMinutes" INTEGER NOT NULL DEFAULT 20,
    "targetHskLevel" INTEGER NOT NULL DEFAULT 1,
    "showPinyin" BOOLEAN NOT NULL DEFAULT true,
    "showToneColors" BOOLEAN NOT NULL DEFAULT true,
    "showTranslation" BOOLEAN NOT NULL DEFAULT true,
    "theme" TEXT NOT NULL DEFAULT 'light'
);

-- CreateIndex
CREATE UNIQUE INDEX "Vocabulary_hanzi_key" ON "Vocabulary"("hanzi");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_slug_key" ON "Unit"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "MockExam_slug_key" ON "MockExam"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "OfficeScenario_slug_key" ON "OfficeScenario"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "SrsCard_vocabId_key" ON "SrsCard"("vocabId");

-- CreateIndex
CREATE UNIQUE INDEX "SrsCard_vocabHanzi_key" ON "SrsCard"("vocabHanzi");

-- CreateIndex
CREATE UNIQUE INDEX "StudyLog_dateKey_key" ON "StudyLog"("dateKey");
