let mockNotifications = [
    {
        id: "648f1a2b3c4d5e6f7a8b9c01",
        studentId: "1042",
        type: "Placement",
        title: "CSX Corporation Hiring",
        message: "CSX Corporation has opened applications for Software Engineer roles.",
        isRead: false,
        createdAt: new Date("2026-06-10T11:45:00.000Z")
    },
    {
        id: "648f1a2b3c4d5e6f7a8b9c02",
        studentId: "1042",
        type: "Result",
        title: "Mid-Sem Exam Results",
        message: "Your Mid-Sem results for Advanced DBMS are out.",
        isRead: false,
        createdAt: new Date("2026-06-10T10:30:00.000Z")
    },
    {
        id: "648f1a2b3c4d5e6f7a8b9c03",
        studentId: "9999", 
        type: "Event",
        title: "Farewell Party",
        message: "Join the seniors farewell party tomorrow at 4 PM.",
        isRead: false,
        createdAt: new Date("2026-06-09T17:00:00.000Z")
    }
];

exports.getNotifications = (req, res) => {
    try {
        const studentId = req.studentId; 
        
        const userNotifications = mockNotifications.filter(n => n.studentId === studentId);

        return res.status(200).json({
            success: true,
            data: {
                notifications: userNotifications,
                pagination: {
                    total: userNotifications.length,
                    page: 1,
                    limit: 10
                }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: { message: error.message } });
    }
};

exports.markAsRead = (req, res) => {
    try {
        const { id } = req.params;
        const studentId = req.studentId;

        const notification = mockNotifications.find(n => n.id === id && n.studentId === studentId);

        if (!notification) {
            return res.status(404).json({
                success: false,
                error: {
                    code: "RESOURCE_NOT_FOUND",
                    message: "Notification with the given ID does not exist for this student."
                }
            });
        }

        notification.isRead = true;

        return res.status(200).json({
            success: true,
            message: "Notification marked as read successfully.",
            data: { id: notification.id, isRead: notification.isRead }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: { message: error.message } });
    }
};

exports.markAllAsRead = (req, res) => {
    try {
        const studentId = req.studentId;
        let count = 0;

        mockNotifications.forEach(n => {
            if (n.studentId === studentId && !n.isRead) {
                n.isRead = true;
                count++;
            }
        });

        return res.status(200).json({
            success: true,
            data: { updatedCount: count }
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: { message: error.message } });
    }
};