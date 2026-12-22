export interface PracticeMissedOption {
  readonly optionId: string;
  readonly position: number;
  readonly value: string;
}

export interface PracticeMissedQuestion {
  readonly questionId: string;
  readonly position: number;
  readonly questionText: string;
  readonly imageUrl: string | null;
  readonly previousSelectedOptionId: string | null;
  readonly options: readonly PracticeMissedOption[];
}

export interface PracticeMissedQuestionsResponse {
  readonly attemptId: string;
  readonly quizId: string;
  readonly quizTitle: string;
  readonly totalQuestions: number;
  readonly totalMissedCount: number;
  readonly awardXp: 0;
  readonly questions: readonly PracticeMissedQuestion[];
}

export interface PracticeMissedOptionExplanation {
  readonly optionId: string;
  readonly isCorrect: boolean;
  readonly explanation: string | null;
}

export interface CheckMissedQuestionPayload {
  readonly questionId: string;
  readonly selectedOptionId: string;
}

export interface CheckMissedQuestionResponse {
  readonly attemptId: string;
  readonly questionId: string;
  readonly selectedOptionId: string;
  readonly isCorrect: boolean;
  readonly correctOptionId: string | null;
  readonly questionExplanation: string | null;
  readonly optionExplanations: readonly PracticeMissedOptionExplanation[];
}
