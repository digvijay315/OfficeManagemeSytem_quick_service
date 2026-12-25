const Task = require('../models/Task');
const Fund = require('../models/Fund');
const SalaryPayment = require('../models/SalaryPayment');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const PredefinedTask = require('../models/PredefinedTask');

const mongoose = require('mongoose');
const { getPagination } = require('../utils/pagination');

const getTasks = async (req, res) => {
    const tasks = await Task.find({ staff_id: req.user._id }).sort({ date: -1 });
    res.json(tasks);
};

const getGroupedTasks = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    
    const pipeline = [
        { $match: { staff_id: new mongoose.Types.ObjectId(req.user._id) } },
        { $sort: { _id: -1 } },
        { $group: { _id: "$date", date: { $first: "$date" }, tasks: { $push: "$$ROOT" } } },
        { $sort: { date: -1 } }
    ];

    const groupedTasks = await Task.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]);
    const totalGroups = await Task.aggregate([...pipeline, { $count: "total" }]);
    const total = totalGroups.length > 0 ? totalGroups[0].total : 0;

    res.json({ data: groupedTasks, total, page, pages: Math.ceil(total / limit) });
};

const updateTask = async (req, res) => {
    const {
        status,
        comment,
        images,
        paymentAmount,
        paymentMode,
        paymentSlipUrls,
        serviceItems,
        completionLocation,
        customer_signature,
        customer_rating
    } = req.body;

    const normalizedItems = Array.isArray(serviceItems)
        ? serviceItems.map((item) => {
            const rate = Number(item.rate) || 0;
            const qty = Math.max(1, Number(item.qty) || 1);
            return {
                itemId: item.itemId && mongoose.Types.ObjectId.isValid(item.itemId) ? item.itemId : undefined,
                title: item.title || '',
                category: item.category || '',
                rate,
                unit: item.unit || '',
                qty,
                total: rate * qty
            };
        })
        : [];

    await Task.findOneAndUpdate({ _id: req.params.id, staff_id: req.user._id }, {
        status,
        comment,
        images,
        paymentAmount: Number(paymentAmount) || 0,
        paymentMode: paymentMode || 'none',
        paymentSlipUrls,
        serviceItems: normalizedItems,
        completionLocation,
        customer_signature,
        customer_rating: customer_rating || 0
    });
    res.json({ success: true });
};

const getRateList = async (req, res) => {
    try {
        const items = await PredefinedTask.find({ itemType: 'rate' }).sort({ _id: -1 });
        res.json({ data: items });
    } catch {
        res.status(500).json({ error: 'Error fetching rate list' });
    }
};

const createAdditionalTask = async (req, res) => {
    const { title, description, date, type, images, completionLocation } = req.body;
    const task = await Task.create({ 
        staff_id: req.user._id, 
        title, 
        description, 
        date, 
        type: type || 'additional', 
        status: 'completed',
        images: images || [],
        verificationStatus: 'pending',
        completionLocation
    });
    res.json(task);
};

const getFunds = async (req, res) => {
    const { month } = req.query;
    
    let query = { staff_id: req.user._id };
    if (month) {
        query.date = { $regex: `^${month}` };
    }

    const funds = await Fund.find(query).sort({ date: -1 });
    
    let salaryQuery = { staff_id: req.user._id };
    if (month) {
        salaryQuery.month = month;
    }
    const salaryPayments = await SalaryPayment.find(salaryQuery).sort({ date: -1 });

    const rewardsQuery = { 
        staff_id: req.user._id, 
        verificationStatus: 'verified', 
        rewardAmount: { $gt: 0 } 
    };
    if (month) {
        rewardsQuery.date = { $regex: `^${month}` };
    }

    const rewardTasks = await Task.find(rewardsQuery);
    const totalRewards = rewardTasks.reduce((sum, t) => sum + (t.rewardAmount || 0), 0);

    const combined = [
        ...funds.map(f => ({ ...f.toObject(), type: 'advance' })),
        ...salaryPayments.map(s => ({ ...s.toObject(), type: 'salary', description: `Final Salary for ${s.month}`, status: 'approved' })),
        ...rewardTasks.map(t => ({
            id: t._id,
            date: t.date,
            type: 'reward',
            description: `Reward for: ${t.title}`,
            status: 'approved',
            amount: t.rewardAmount
        }))
    ];
    
    combined.sort((a, b) => new Date(b.date) - new Date(a.date));

    const approvedFunds = combined.filter(f => f.type === 'advance' && f.status === 'approved');
    const totalTaken = approvedFunds.reduce((sum, f) => sum + f.amount, 0);

    const baseSalary = req.user.salary || 0;
    const salary = baseSalary + totalRewards;
    const remaining = salary - totalTaken;

    res.json({ salary, baseSalary, totalRewards, totalTaken, remaining, funds: combined });
};

const getTodayAttendance = async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const attendance = await Attendance.findOne({ staff_id: req.user._id, date: today });
    res.json(attendance || null);
};

const startAttendance = async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const { start_time, start_location, start_image_url } = req.body;
    
    const existing = await Attendance.findOne({ staff_id: req.user._id, date: today });
    if (existing) return res.status(400).json({ error: 'Attendance already started today' });

    const attendance = await Attendance.create({
        staff_id: req.user._id, date: today, start_time, start_location, start_image_url
    });
    res.json(attendance);
};

const stopAttendance = async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const { end_time, end_location, image_url } = req.body;
    
    await Attendance.findOneAndUpdate(
        { staff_id: req.user._id, date: today },
        { end_time, end_location, image_url }
    );
    res.json({ success: true });
};

const { sendToAdmins } = require('../utils/sse');

const requestAdvance = async (req, res) => {
    const { amount, description, date } = req.body;
    try {
        const fund = await Fund.create({
            staff_id: req.user._id,
            amount,
            description,
            date,
            status: 'pending'
        });
        
        sendToAdmins('advance_request', {
            id: fund._id,
            staffName: req.user.name,
            amount: amount,
            message: `${req.user.name} requested an advance of ₹${amount}.`
        });

        res.json(fund);
    } catch (err) {
        res.status(500).json({ error: 'Error requesting advance' });
    }
};

const getRewardsAndRevenue = async (req, res) => {
    const { month } = req.query; // format: 'YYYY-MM'
    
    let query = { staff_id: req.user._id };
    if (month) {
        query.date = { $regex: `^${month}` };
    }

    try {
        const tasks = await Task.find(query).sort({ date: -1 });
        
        // Filter tasks that generated revenue
        const revenueTasks = tasks.filter(t => t.paymentAmount > 0);
        const totalRevenue = revenueTasks.reduce((sum, t) => sum + t.paymentAmount, 0);
        
        // Filter verified additional tasks that might have rewards
        const rewardTasks = tasks.filter(t => t.type === 'additional' && t.verificationStatus === 'verified');
        const totalRewards = rewardTasks.reduce((sum, t) => sum + (t.rewardAmount || 0), 0);

        res.json({
            totalRevenue,
            totalRewards,
            revenueTasks,
            rewardTasks
        });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching rewards and revenue' });
    }
};

const getProfile = async (req, res) => {
    try {
        const staff = await User.findById(req.user._id);
        res.json(staff);
    } catch (err) {
        res.status(500).json({ error: 'Error fetching profile' });
    }
};

const updateProfile = async (req, res) => {
    try {
        // Staff should only update certain fields, prevent changing salary, role, etc.
        const { name, email, mobile, Upload, documentName, documentNo, address, bankName, accountNo, ifscCode, branchName } = req.body;
        const staff = await User.findByIdAndUpdate(
            req.user._id,
            { name, email, mobile, Upload, documentName, documentNo, address, bankName, accountNo, ifscCode, branchName },
            { new: true }
        );
        res.json({ success: true, user: { id: staff.id, name: staff.name, email: staff.email, mobile: staff.mobile, Upload: staff.Upload } });
    } catch (err) {
        res.status(500).json({ error: 'Error updating profile' });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const staff = await User.findById(req.user._id);
        
        if (!staff) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (staff.password !== currentPassword) {
            return res.status(400).json({ error: 'Incorrect current password' });
        }
        
        staff.password = newPassword;
        await staff.save();
        
        res.json({ success: true, message: 'Password changed successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Error changing password' });
    }
};

const updateRewardCount = async (req, res) => {
    const { count } = req.body;
    try {
        await User.findByIdAndUpdate(req.user._id, { lastSeenRewardCount: count });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update reward count' });
    }
};

const getMonthlyReport = async (req, res) => {
    const { month } = req.params;
    const staff_id = req.user._id;
    try {
        const staff = await User.findById(staff_id);
        if (!staff) return res.status(404).json({ error: 'Staff not found' });

        const funds = await Fund.find({ staff_id, date: { $regex: `^${month}` }, status: 'approved' });
        const rewardTasks = await Task.find({ 
            staff_id,
            date: { $regex: `^${month}` }, 
            verificationStatus: 'verified', 
            rewardAmount: { $gt: 0 } 
        });
        const attendances = await Attendance.find({ staff_id, date: { $regex: `^${month}` } }).sort({ date: 1 });
        
        const year = parseInt(month.split('-')[0]);
        const monthNum = parseInt(month.split('-')[1]);
        const totalDaysInMonth = new Date(year, monthNum, 0).getDate();
        
        let elapsedDays = totalDaysInMonth;
        const today = new Date();
        
        if (today.getFullYear() === year && (today.getMonth() + 1) === monthNum) {
            elapsedDays = today.getDate() - 1; 
            if (elapsedDays < 0) elapsedDays = 0;
        } else if (new Date(year, monthNum - 1) > today) {
            elapsedDays = 0;
        }

        const datesToCheck = [];
        for (let i = 1; i <= elapsedDays; i++) {
            const dayStr = String(i).padStart(2, '0');
            datesToCheck.push(`${month}-${dayStr}`);
        }

        const presentDates = new Set(attendances.map(a => a.date));
        const absentDates = datesToCheck.filter(d => !presentDates.has(d));
        
        const baseSalary = staff.salary || 0;
        const dailySalary = baseSalary / 30;
        const totalDeduction = Math.round(absentDates.length * dailySalary);
        
        const totalAdvance = funds.reduce((sum, f) => sum + f.amount, 0);
        const totalReward = rewardTasks.reduce((sum, t) => sum + (t.rewardAmount || 0), 0);
        const netSalary = baseSalary + totalReward - totalAdvance - totalDeduction;

        res.json({
            staff: {
                name: staff.name,
                email: staff.email,
                mobile: staff.mobile,
                baseSalary
            },
            summary: {
                month,
                totalDaysInMonth,
                elapsedDays,
                presentDays: presentDates.size,
                absentDays: absentDates.length,
                dailySalary: Math.round(dailySalary),
                totalDeduction,
                totalAdvance,
                totalReward,
                netSalary
            },
            attendances: attendances.map(a => ({ date: a.date, start_time: a.start_time, end_time: a.end_time })),
            absentDates,
            advances: funds.map(f => ({ date: f.date, amount: f.amount, description: f.description })),
            rewards: rewardTasks.map(t => ({ date: t.date, amount: t.rewardAmount, title: t.title }))
        });
    } catch (err) {
        res.status(500).json({ error: 'Error generating report data' });
    }
};

module.exports = {
    getTasks, getGroupedTasks, updateTask, createAdditionalTask, getRateList,
    getFunds, requestAdvance,
    getTodayAttendance, startAttendance, stopAttendance,
    getRewardsAndRevenue, getProfile, updateProfile, changePassword,
    updateRewardCount, getMonthlyReport
};
