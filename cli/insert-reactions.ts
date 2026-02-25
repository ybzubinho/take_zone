import connectDb from '../configs/db.ts';
import ReactionModel from '../models/Reaction.ts';

async function insertReactions() {
    await connectDb();

    const reactions_list = [
        {
            name: 'like',
            class_name: 'li-react r-like',
            imoji: '👍'
        },
        {
            name: 'celebrate',
            class_name: 'li-react r-cele',
            imoji: '👏'
        },
        {
            name: 'support',
            class_name: 'li-react r-support',
            imoji: '🤲'
        },
        {
            name: 'love',
            class_name: 'li-react r-love',
            imoji: '❤️'
        }, {
            name: 'insightful',
            class_name: 'li-react r-insight',
            imoji: '💡'
        },
        {
            name: 'funny',
            class_name: 'li-react r-funny',
            imoji: '😂'
        }
    ];

    await ReactionModel.insertMany(reactions_list);   
}

insertReactions().catch( err => console.log(err) );

console.log("Reaction import done");