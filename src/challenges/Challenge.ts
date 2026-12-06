export interface Challenge {
    id: string;
    code: string;
    question: string;
    choices: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    language: string;
}