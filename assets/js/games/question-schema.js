/* Chuẩn hóa câu hỏi thành bản ghi có định danh ổn định.
   Không sửa mảng câu hỏi legacy; mức độ và cấp độ tư duy để null cho đến khi được rà soát chuyên môn. */
(()=>{
  const sourceGames = games.filter(game => !['fishing','matching','crossword'].includes(game.mode));
  const records = [];
  for (const game of sourceGames) {
    (game.questions || []).forEach((item, index) => {
      if (!Array.isArray(item) || item.length < 4 ||
          typeof item[0] !== 'string' || !Array.isArray(item[1]) ||
          !Number.isInteger(item[2]) || item[2] < 0 || item[2] >= item[1].length) {
        throw new Error('Câu hỏi không hợp lệ: ' + game.id + ' #' + (index + 1));
      }
      records.push(Object.freeze({
        id: game.id + '-' + String(index + 1).padStart(3, '0'),
        grade: game.grade,
        topic: game.topic,
        sourceGameId: game.id,
        question: item[0],
        options: Object.freeze(item[1].slice()),
        correctIndex: item[2],
        explanation: typeof item[3] === 'string' ? item[3] : '',
        difficulty: null,
        cognitiveLevel: null,
        schemaVersion: 1
      }));
    });
  }
  const ids = new Set(records.map(record => record.id));
  if (ids.size !== records.length) throw new Error('Phát hiện mã câu hỏi trùng lặp.');
  window.bioQuestionRecords = Object.freeze(records);
  window.bioQuestionSchemaStats = Object.freeze({
    total: records.length,
    byGrade: records.reduce((acc, item) => {
      acc[item.grade] = (acc[item.grade] || 0) + 1;
      return acc;
    }, {}),
    awaitingClassification: records.length
  });
})();
