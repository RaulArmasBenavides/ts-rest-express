import { Attempt } from './attempt.model';
import { Option } from './option.model';
import { Question } from './question.model';
import { Test } from './test.model';
import { User } from './user.model';

// Se importa desde models/index.ts para que las relaciones se registren una sola vez.
User.hasMany(Test, { foreignKey: 'teacherId', as: 'tests' });
Test.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });

Test.hasMany(Question, { foreignKey: 'testId', as: 'questions', onDelete: 'CASCADE', hooks: true });
Question.belongsTo(Test, { foreignKey: 'testId' });

Question.hasMany(Option, { foreignKey: 'questionId', as: 'options', onDelete: 'CASCADE', hooks: true });
Option.belongsTo(Question, { foreignKey: 'questionId' });

User.hasMany(Attempt, { foreignKey: 'userId', as: 'attempts' });
Attempt.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Test.hasMany(Attempt, { foreignKey: 'testId', as: 'attempts', onDelete: 'CASCADE', hooks: true });
Attempt.belongsTo(Test, { foreignKey: 'testId', as: 'test' });
