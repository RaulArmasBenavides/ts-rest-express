import { CustomError } from '../errors/CustomError';
import { Option } from '../../infrastructure/data/models/option.model';
import { Question } from '../../infrastructure/data/models/question.model';
import { Test } from '../../infrastructure/data/models/test.model';
import { Attempt } from '../../infrastructure/data/models/attempt.model';
import db from '../../infrastructure/data/db/connection';

export interface CreateTestInput {
  title?: string;
  description?: string;
  questions?: {
    text?: string;
    options?: { text?: string; isCorrect?: boolean }[];
  }[];
}

export interface SubmitAttemptInput {
  // questionId -> optionId elegido
  answers?: Record<string, number>;
}

const questionInclude = (withAnswers: boolean) => ({
  model: Question,
  as: 'questions',
  separate: true,
  order: [['position', 'ASC']] as [string, string][],
  include: [
    {
      model: Option,
      as: 'options',
      attributes: withAnswers ? undefined : ['id', 'questionId', 'text'],
    },
  ],
});

export const listTests = async () => {
  const tests = await Test.findAll({
    attributes: ['id', 'title', 'description', 'teacherId'],
    include: [{ association: 'teacher', attributes: ['id', 'name'] }],
    order: [['id', 'DESC']],
  });
  return tests;
};

export const getTest = async (id: number, userId: number) => {
  const test = await Test.findByPk(id, {
    include: [questionInclude(false)],
  });
  if (!test) throw CustomError.notFound('Test no encontrado');

  // El docente dueño ve también las respuestas correctas.
  if (test.teacherId === userId) {
    return Test.findByPk(id, { include: [questionInclude(true)] });
  }
  return test;
};

export const createTest = async (teacherId: number, input: CreateTestInput) => {
  const title = input.title?.trim();
  const questions = input.questions ?? [];

  if (!title) throw CustomError.badRequest('El título es obligatorio');
  if (questions.length === 0) throw CustomError.badRequest('El test debe tener al menos una pregunta');

  questions.forEach((q, i) => {
    const options = q.options ?? [];
    if (!q.text?.trim()) throw CustomError.badRequest(`La pregunta ${i + 1} no tiene texto`);
    if (options.length < 2) throw CustomError.badRequest(`La pregunta ${i + 1} necesita al menos 2 opciones`);
    if (!options.some((o) => o.isCorrect)) {
      throw CustomError.badRequest(`La pregunta ${i + 1} necesita una opción correcta`);
    }
  });

  return db.transaction(async (t) => {
    const test = await Test.create(
      { title, description: input.description?.trim() || null, teacherId },
      { transaction: t },
    );

    for (const [index, q] of questions.entries()) {
      const question = await Question.create(
        { testId: test.id, text: q.text!.trim(), position: index },
        { transaction: t },
      );
      await Option.bulkCreate(
        (q.options ?? []).map((o) => ({
          questionId: question.id,
          text: String(o.text ?? '').trim(),
          isCorrect: !!o.isCorrect,
        })),
        { transaction: t },
      );
    }

    return test;
  });
};

export const deleteTest = async (id: number, teacherId: number) => {
  const test = await Test.findByPk(id);
  if (!test) throw CustomError.notFound('Test no encontrado');
  if (test.teacherId !== teacherId) throw CustomError.forbidden('Solo el docente dueño puede borrar este test');
  await test.destroy();
};

/** Califica en el servidor: nunca confía en la puntuación enviada por el cliente. */
export const submitAttempt = async (userId: number, testId: number, input: SubmitAttemptInput) => {
  const test = await Test.findByPk(testId, { include: [questionInclude(true)] });
  if (!test) throw CustomError.notFound('Test no encontrado');

  const questions = (test as Test & { questions: Question[] }).questions ?? [];
  const answers = input.answers ?? {};
  let score = 0;

  const review = questions.map((q) => {
    const options = (q as Question & { options: Option[] }).options ?? [];
    const chosenId = Number(answers[String(q.id)]);
    const correct = options.find((o) => o.isCorrect);
    const isRight = !!correct && chosenId === correct.id;
    if (isRight) score++;
    return {
      questionId: q.id,
      chosenOptionId: Number.isFinite(chosenId) ? chosenId : null,
      correctOptionId: correct?.id ?? null,
      isCorrect: isRight,
    };
  });

  const attempt = await Attempt.create({ userId, testId, score, total: questions.length });
  return { attemptId: attempt.id, score, total: questions.length, review };
};

export const listMyAttempts = async (userId: number) =>
  Attempt.findAll({
    where: { userId },
    include: [{ association: 'test', attributes: ['id', 'title'] }],
    order: [['createdAt', 'DESC']],
  });
