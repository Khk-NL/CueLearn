/** 网页第一课的学习记录只能由本人追加和读取。 */
migrate((app) => {
    const users = app.findCollectionByNameOrId('users');
    const read = '@request.auth.id != "" && owner = @request.auth.id';
    app.save(new Collection({
        type: 'base',
        name: 'web_lesson_events',
        listRule: read,
        viewRule: read,
        createRule: '@request.auth.id != "" && @request.body.owner = @request.auth.id',
        updateRule: null,
        deleteRule: null,
        fields: [
            { name: 'owner', type: 'relation', collectionId: users.id, required: true, maxSelect: 1, cascadeDelete: true },
            { name: 'lesson', type: 'text', required: true },
            { name: 'request_id', type: 'text', required: true },
            { name: 'kind', type: 'text', required: true },
            { name: 'input', type: 'json', required: true },
            { name: 'result', type: 'json', required: true },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_web_lesson_request ON web_lesson_events (owner, lesson, request_id)'],
    }));
}, (app) => {
    app.delete(app.findCollectionByNameOrId('web_lesson_events'));
});
