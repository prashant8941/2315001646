const PRIORITY_WEIGHTS = {
    'Placement': 3,
    'Result': 2,
    'Event': 1
};

const sortNotificationsByPriority = (notifications) => {
    if (!Array.isArray(notifications)) return [];

    return [...notifications].sort((a, b) => {
        const weightA = PRIORITY_WEIGHTS[a.Type] || 0;
        const weightB = PRIORITY_WEIGHTS[b.Type] || 0;


        if (weightA !== weightB) {
            return weightB - weightA;
        }


        const dateA = new Date(a.Timestamp);
        const dateB = new Date(b.Timestamp);
        return dateB - dateA;
    });
};

module.exports = { sortNotificationsByPriority };