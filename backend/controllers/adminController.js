const User = require('../models/User');
const Task = require('../models/Task');
const Fund = require('../models/Fund');
const SalaryPayment = require('../models/SalaryPayment');
const Attendance = require('../models/Attendance');
const PredefinedTask = require('../models/PredefinedTask');
const { staffSchema, subadminSchema } = require('../validations/staffValidation');
const mongoose = require('mongoose');
const { getPagination } = require('../utils/pagination');
const ExcelJS = require('exceljs');

const getGroupedTasks = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    const { staff_id, dateFilter } = req.query;

    const matchStage = {};
    if (staff_id) matchStage.staff_id = new mongoose.Types.ObjectId(staff_id);
    
    if (dateFilter) {
        if (dateFilter === 'today') {
            matchStage.date = new Date().toISOString().split('T')[0];
        } else if (dateFilter === 'tomorrow') {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            matchStage.date = d.toISOString().split('T')[0];
        } else if (dateFilter !== 'all') {
            matchStage.date = dateFilter; // custom date
        }
    }

    const pipeline = [
        { $match: matchStage },
        { $sort: { _id: -1 } },
        { 
            $group: { 
                _id: { date: "$date", staff_id: "$staff_id" }, 
                date: { $first: "$date" },
                staff_id: { $first: "$staff_id" },
                tasks: { $push: "$$ROOT" } 
            } 
        },
        { 
            $lookup: { 
                from: 'users', 
                localField: 'staff_id', 
                foreignField: '_id', 
                as: 'staff' 
            } 
        },
        { $unwind: { path: "$staff", preserveNullAndEmptyArrays: true } },
        { $sort: { date: -1 } }
    ];

    const groupedTasks = await Task.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]);
    const totalGroups = await Task.aggregate([...pipeline, { $count: "total" }]);
    const total = totalGroups.length > 0 ? totalGroups[0].total : 0;

    res.json({ data: groupedTasks, total, page, pages: Math.ceil(total / limit) });
};

const getPendingVerificationTasks = async (req, res) => {
    try {
        const tasks = await Task.find({ type: 'additional', verificationStatus: 'pending' })
            .populate('staff_id', 'name email Upload')
            .sort({ date: -1, _id: -1 });
        
        // Transform to add 'staff' property for the frontend
        const transformed = tasks.map(t => ({
            ...t.toObject(),
            staff: t.staff_id
        }));
        res.json({ data: transformed });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching pending tasks' });
    }
};

const getStaff = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    const total = await User.countDocuments({ role: 'staff' });
    const staff = await User.find({ role: 'staff' }).skip(skip).limit(limit).sort({ _id: -1 });
    res.json({ data: staff, total, page, pages: Math.ceil(total / limit) });
};

const createStaff = async (req, res) => {
    const { error } = staffSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { name, email, password, mobile, salary, Upload, documentName, documentNo, address, bankName, accountNo, ifscCode, branchName, joinedDate } = req.body;
    try {
        const dateToSave = joinedDate || new Date().toISOString().split('T')[0];
        const staff = await User.create({ name, email, password, role: 'staff', mobile, salary: salary || 0, Upload, documentName, documentNo, address, bankName, accountNo, ifscCode, branchName, joinedDate: dateToSave });
        res.json(staff);
    } catch (err) {
        res.status(400).json({ error: 'Error creating staff (Email might be duplicate)' });
    }
};

const updateStaff = async (req, res) => {
    try {
        const staff = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(staff);
    } catch (err) {
        res.status(400).json({ error: 'Error updating staff' });
    }
};

const deleteStaff = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: 'Error deleting staff' });
    }
};

const getSubadmins = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    const total = await User.countDocuments({ role: 'subadmin' });
    const subadmins = await User.find({ role: 'subadmin' }).skip(skip).limit(limit).sort({ _id: -1 });
    res.json({ data: subadmins, total, page, pages: Math.ceil(total / limit) });
};

const createSubadmin = async (req, res) => {
    const { error } = subadminSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { name, email, password, mobile } = req.body;
    try {
        const subadmin = await User.create({ name, email, password, role: 'subadmin', mobile });
        res.json(subadmin);
    } catch (err) {
        res.status(400).json({ error: 'Error creating subadmin (Email might be duplicate)' });
    }
};

const updateSubadmin = async (req, res) => {
    try {
        const subadmin = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(subadmin);
    } catch (err) {
        res.status(400).json({ error: 'Error updating subadmin' });
    }
};

const deleteSubadmin = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: 'Error deleting subadmin' });
    }
};

const { sendToUser } = require('../utils/sse');

const assignTask = async (req, res) => {
    const { staff_id, title, description, date, type, images, customer_name, customer_mobile, customer_address, problem, serviceCharge } = req.body;
    try {
        const task = await Task.create({ staff_id, title, description, date, type: type || 'regular', images: images || [], customer_name, customer_mobile, customer_address, problem, serviceCharge });
        
        sendToUser(staff_id, 'new_task', {
            id: task._id,
            title,
            message: `New task assigned: ${title}`
        });

        res.json(task);
    } catch (error) {
        res.status(400).json({ error: 'Error assigning task' });
    }
};

const recordFund = async (req, res) => {
    const { staff_id, amount, date, description } = req.body;
    try {
        const fund = await Fund.create({ staff_id, amount, date, description });
        res.json(fund);
    } catch (error) {
        res.status(400).json({ error: 'Error recording fund' });
    }
};

const getFundsSummary = async (req, res) => {
    const { month } = req.params; // format: 'YYYY-MM'
    const { page, limit, skip } = getPagination(req);
    try {
        let staffMembers = await User.find({ role: 'staff' });
        
        // Filter out staff who joined after the selected month
        staffMembers = staffMembers.filter(staff => {
            if (!staff.joinedDate) return true; // if no joined date, assume old staff
            const joinedMonth = staff.joinedDate.substring(0, 7);
            return joinedMonth <= month;
        });

        const allFunds = await Fund.find({ date: { $regex: `^${month}` }, status: 'approved' });
        const allPayments = await SalaryPayment.find({ month });
        const allRewardTasks = await Task.find({ 
            date: { $regex: `^${month}` }, 
            verificationStatus: 'verified', 
            rewardAmount: { $gt: 0 } 
        });
        const allAttendances = await Attendance.find({ date: { $regex: `^${month}` } });

        // Calculate days logic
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

        const summary = staffMembers.map(staff => {
            const staffFunds = allFunds.filter(f => f.staff_id.toString() === staff.id);
            const totalAdvance = staffFunds.reduce((sum, f) => sum + f.amount, 0);
            
            const staffRewards = allRewardTasks.filter(t => t.staff_id && t.staff_id.toString() === staff.id);
            const totalReward = staffRewards.reduce((sum, t) => sum + (t.rewardAmount || 0), 0);

            const payment = allPayments.find(p => p.staff_id.toString() === staff.id);
            const baseSalary = staff.salary || 0;
            
            // Attendance deduction calculation
            const staffAttendances = allAttendances.filter(a => a.staff_id.toString() === staff.id);
            const presentDates = new Set(staffAttendances.map(a => a.date));
            
            let absentDays = 0;
            datesToCheck.forEach(d => {
                if (!presentDates.has(d)) {
                    absentDays++;
                }
            });

            const dailySalary = baseSalary / 30;
            const totalDeduction = Math.round(absentDays * dailySalary);
            
            const effectiveSalary = baseSalary + totalReward - totalAdvance - totalDeduction;
            
            return {
                staff_id: staff.id,
                name: staff.name,
                email: staff.email,
                pic: staff.Upload?.pic?.[0] || null,
                baseSalary,
                totalReward,
                totalAdvance,
                totalDeduction,
                absentDays,
                dailySalary: Math.round(dailySalary),
                remainingSalary: effectiveSalary,
                isPaid: !!payment,
                paymentDetails: payment || null
            };
        });
        
        const total = summary.length;
        const paginatedSummary = summary.slice(skip, skip + limit);
        
        res.json({ data: paginatedSummary, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        console.error('Error in getFundsSummary:', err);
        res.status(500).json({ error: 'Error fetching summary' });
    }
};

const getStaffMonthlyReport = async (req, res) => {
    const { month, staff_id } = req.params;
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

const paySalary = async (req, res) => {
    const { staff_id, month, amount, slipUrl } = req.body;
    const date = new Date().toISOString().split('T')[0];
    try {
        const payment = await SalaryPayment.create({ staff_id, month, amount, date, slipUrl });
        res.json(payment);
    } catch (err) {
        res.status(400).json({ error: 'Error recording salary payment' });
    }
};

const getAttendance = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    const total = await Attendance.countDocuments();
    const attendances = await Attendance.find().populate('staff_id', 'name email Upload').sort({ date: -1 }).skip(skip).limit(limit);
    
    // Transform to match previous structure where staff_name is top level
    const transformed = attendances.map(a => ({
        id: a._id,
        date: a.date,
        staff_name: a.staff_id ? a.staff_id.name : 'Unknown',
        staff_email: a.staff_id ? a.staff_id.email : '',
        staff_pic: a.staff_id?.Upload?.pic?.[0] || null,
        start_time: a.start_time,
        end_time: a.end_time,
        start_location: a.start_location,
        end_location: a.end_location,
        start_image_url: a.start_image_url,
        image_url: a.image_url
    }));
    res.json({ data: transformed, total, page, pages: Math.ceil(total / limit) });
};

const getPredefinedTasks = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req);
        const { search = '', category = '', type = '' } = req.query;

        const filter = {};
        if (type === 'rate') {
            filter.itemType = 'rate';
        } else if (type === 'task') {
            filter.$or = [{ itemType: 'task' }, { itemType: { $exists: false } }];
        }

        if (category && category !== 'all') {
            filter.category = category;
        }
        if (search.trim()) {
            const regex = new RegExp(search.trim(), 'i');
            const searchCondition = [{ title: regex }, { description: regex }];
            if (filter.$or) {
                filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
                delete filter.$or;
            } else {
                filter.$or = searchCondition;
            }
        }

        const categoryQuery = type === 'rate' ? { itemType: 'rate' } : {};
        const [total, tasks, categories] = await Promise.all([
            PredefinedTask.countDocuments(filter),
            PredefinedTask.find(filter).skip(skip).limit(limit).sort({ _id: -1 }),
            PredefinedTask.distinct('category', categoryQuery)
        ]);

        res.json({
            data: tasks,
            total,
            page,
            pages: Math.ceil(total / limit) || 1,
            categories: categories.filter(Boolean).sort()
        });
    } catch (e) {
        res.status(500).json({ error: 'Error fetching predefined tasks' });
    }
};

const buildPredefinedTaskPayload = (body) => ({
    title: body.title?.trim(),
    description: body.description?.trim() || '',
    itemType: body.itemType === 'rate' ? 'rate' : 'task',
    category: body.category?.trim() || 'General',
    rate: body.rate !== undefined && body.rate !== '' ? Number(body.rate) : 0,
    unit: body.unit?.trim() || ''
});

const createPredefinedTask = async (req, res) => {
    try {
        const payload = buildPredefinedTaskPayload(req.body);
        const task = await PredefinedTask.create(payload);
        res.json(task);
    } catch (e) {
        res.status(400).json({ error: 'Error adding predefined task' });
    }
};

const updatePredefinedTask = async (req, res) => {
    try {
        const payload = buildPredefinedTaskPayload(req.body);
        const task = await PredefinedTask.findByIdAndUpdate(req.params.id, payload, {
            new: true,
            runValidators: true
        });
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.json(task);
    } catch (e) {
        res.status(400).json({ error: 'Error updating predefined task' });
    }
};

const deletePredefinedTask = async (req, res) => {
    try {
        await PredefinedTask.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(400).json({ error: 'Error deleting task' });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        // Stats for top cards
        const staffCount = await User.countDocuments({ role: 'staff' });
        const taskCount = await Task.countDocuments({ date: today });
        const attendanceCount = await Attendance.countDocuments({ date: today });
        const emergencyCount = await Task.countDocuments({ status: 'pending', type: 'additional' });
        
        // For charts: Last 7 days data
        const d = new Date();
        d.setDate(d.getDate() - 7);
        const past7DaysStr = d.toISOString().split('T')[0];

        const attendanceData = await Attendance.aggregate([
            { $match: { date: { $gte: past7DaysStr } } },
            { $group: { _id: "$date", count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);
        
        const formatAttendanceChart = attendanceData.map(a => ({
            name: a._id.substring(5), // MM-DD
            Attendance: a.count
        }));

        const tasksData = await Task.aggregate([
            { $match: { date: { $gte: past7DaysStr } } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        let completed = 0;
        let pending = 0;
        tasksData.forEach(t => {
            if (t._id === 'completed') completed = t.count;
            if (t._id === 'pending') pending = t.count;
        });
        
        const taskCompletionChart = [
            { name: 'Completed', value: completed },
            { name: 'Pending', value: pending }
        ];

        res.json({
            staffCount,
            taskCount,
            attendanceCount,
            emergencyCount,
            charts: {
                attendance: formatAttendanceChart,
                taskCompletion: taskCompletionChart
            }
        });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching dashboard stats' });
    }
};

const getAdvanceRequests = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    try {
        const total = await Fund.countDocuments({ status: 'pending' });
        const requests = await Fund.find({ status: 'pending' }).populate('staff_id', 'name email Upload').sort({ _id: -1 }).skip(skip).limit(limit);
        const transformed = requests.map(r => ({
            id: r._id,
            staff_id: r.staff_id._id,
            name: r.staff_id.name,
            email: r.staff_id.email,
            pic: r.staff_id?.Upload?.pic?.[0] || null,
            amount: r.amount,
            date: r.date,
            description: r.description
        }));
        res.json({ data: transformed, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching advance requests' });
    }
};

const getAdvanceHistory = async (req, res) => {
    const { page, limit, skip } = getPagination(req);
    const { month, staff_id } = req.query;

    const query = { status: { $ne: 'pending' } }; // fetch approved and rejected
    const salaryQuery = {};
    
    if (month) {
        query.date = { $regex: `^${month}` };
        salaryQuery.month = month;
    }
    if (staff_id) {
        query.staff_id = new mongoose.Types.ObjectId(staff_id);
        salaryQuery.staff_id = new mongoose.Types.ObjectId(staff_id);
    }

    try {
        const funds = await Fund.find(query).populate('staff_id', 'name email Upload').sort({ _id: -1 });
        const salaryPayments = await SalaryPayment.find(salaryQuery).populate('staff_id', 'name email Upload').sort({ _id: -1 });
        
        let combined = [
            ...funds.map(r => ({
                id: r._id,
                name: r.staff_id?.name || 'Unknown',
                email: r.staff_id?.email || '',
                pic: r.staff_id?.Upload?.pic?.[0] || null,
                amount: r.amount,
                date: r.date,
                description: r.description,
                status: r.status,
                slipUrl: r.slipUrl,
                type: 'advance'
            })),
            ...salaryPayments.map(r => ({
                id: r._id,
                name: r.staff_id?.name || 'Unknown',
                email: r.staff_id?.email || '',
                pic: r.staff_id?.Upload?.pic?.[0] || null,
                amount: r.amount,
                date: r.date,
                description: `Final Salary for ${r.month}`,
                status: 'approved',
                slipUrl: r.slipUrl,
                type: 'salary'
            }))
        ];

        // Sort by date descending
        combined.sort((a, b) => new Date(b.date) - new Date(a.date));

        const total = combined.length;
        const paginatedData = combined.slice(skip, skip + limit);

        res.json({ data: paginatedData, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching history' });
    }
};

const updateAdvanceRequest = async (req, res) => {
    const { id } = req.params;
    const { status, slipUrl } = req.body;
    try {
        const fund = await Fund.findByIdAndUpdate(id, { status, slipUrl }, { new: true });
        res.json(fund);
    } catch (err) {
        res.status(500).json({ error: 'Error updating advance request' });
    }
};

const verifyTask = async (req, res) => {
    const { id } = req.params;
    const { verificationStatus, rewardAmount, rewardSlipUrls } = req.body;
    try {
        const task = await Task.findByIdAndUpdate(id, { 
            verificationStatus, 
            rewardAmount: rewardAmount || 0,
            rewardSlipUrls
        }, { new: true });

        if (verificationStatus === 'verified' && rewardAmount > 0) {
            sendToUser(task.staff_id, 'reward_received', {
                taskId: task._id,
                amount: rewardAmount,
                message: `You received a reward of ₹${rewardAmount} for an additional task!`
            });
        }

        res.json(task);
    } catch (err) {
        res.status(500).json({ error: 'Error verifying task' });
    }
};

const getRevenueReports = async (req, res) => {
    const { month } = req.query; // format: 'YYYY-MM', or empty for all
    
    try {
        let taskQuery = {};
        if (month) {
            taskQuery.date = { $regex: `^${month}` };
        }

        const tasks = await Task.find(taskQuery).populate('staff_id', 'name email Upload');
        
        const totalRevenueThisMonth = tasks.reduce((sum, t) => sum + (t.paymentAmount || 0), 0);
        
        const totalRewardsThisMonth = tasks.filter(t => t.verificationStatus === 'verified')
                                           .reduce((sum, t) => sum + (t.rewardAmount || 0), 0);

        // Group by staff
        const staffMap = {};
        tasks.forEach(t => {
            if (!t.staff_id) return;
            const sId = t.staff_id._id.toString();
            if (!staffMap[sId]) {
                staffMap[sId] = {
                    staff_id: t.staff_id._id,
                    name: t.staff_id.name,
                    email: t.staff_id.email,
                    pic: t.staff_id.Upload?.pic?.[0] || null,
                    revenue: 0,
                    rewards: 0
                };
            }
            staffMap[sId].revenue += (t.paymentAmount || 0);
            if (t.verificationStatus === 'verified') {
                staffMap[sId].rewards += (t.rewardAmount || 0);
            }
        });

        res.json({
            totalRevenueThisMonth,
            totalRewardsThisMonth,
            staffData: Object.values(staffMap).sort((a, b) => b.revenue - a.revenue)
        });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching revenue reports' });
    }
};
const exportTasksToExcel = async (req, res) => {
    const { staff_id, dateFilter } = req.query;

    const matchStage = {};
    if (staff_id) matchStage.staff_id = new mongoose.Types.ObjectId(staff_id);
    
    if (dateFilter) {
        if (dateFilter === 'today') {
            matchStage.date = new Date().toISOString().split('T')[0];
        } else if (dateFilter === 'tomorrow') {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            matchStage.date = d.toISOString().split('T')[0];
        } else if (dateFilter !== 'all') {
            matchStage.date = dateFilter;
        }
    }

    try {
        const tasks = await Task.find(matchStage).populate('staff_id', 'name email').sort({ date: -1, _id: -1 });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Tasks');

        worksheet.columns = [
            { header: 'Date', key: 'date', width: 15 },
            { header: 'Staff Name', key: 'staffName', width: 20 },
            { header: 'Task Title', key: 'title', width: 30 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Type', key: 'type', width: 15 },
            { header: 'Customer Name', key: 'customerName', width: 20 },
            { header: 'Customer Mobile', key: 'customerMobile', width: 15 },
            { header: 'Customer Address', key: 'customerAddress', width: 30 },
            { header: 'Rating', key: 'rating', width: 10 },
            { header: 'Payment Amount', key: 'paymentAmount', width: 15 },
            { header: 'Payment Mode', key: 'paymentMode', width: 15 },
            { header: 'Location', key: 'location', width: 20 },
        ];

        tasks.forEach(task => {
            worksheet.addRow({
                date: task.date,
                staffName: task.staff_id ? task.staff_id.name : 'Unknown',
                title: task.title,
                description: task.description,
                status: task.status,
                type: task.type,
                customerName: task.customer_name || '',
                customerMobile: task.customer_mobile || '',
                customerAddress: task.customer_address || '',
                rating: task.customer_rating || '',
                paymentAmount: task.paymentAmount || 0,
                paymentMode: task.paymentMode || '',
                location: task.completionLocation || ''
            });
        });

        worksheet.getRow(1).font = { bold: true };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=tasks_export.xlsx');

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error generating Excel file' });
    }
};

const updateTaskByAdmin = async (req, res) => {
    try {
        const { title, description, date, type, staff_id, customer_name, customer_mobile, customer_address, problem, serviceCharge } = req.body;
        const updateData = { title, description, date, type, customer_name, customer_mobile, customer_address, problem, serviceCharge };
        if (staff_id) updateData.staff_id = staff_id;
        
        const task = await Task.findByIdAndUpdate(req.params.id, updateData, { new: true });
        res.json(task);
    } catch (err) {
        res.status(400).json({ error: 'Error updating task' });
    }
};

const deleteTaskByAdmin = async (req, res) => {
    try {
        await Task.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: 'Error deleting task' });
    }
};

const getDetailedRevenueReport = async (req, res) => {
    const { month, staff_id, startDate, endDate, date } = req.query; // added filters
    const { page, limit, skip } = getPagination(req);
    console.log("getDetailedRevenueReport called with query:", req.query);
    try {
        let query = { paymentAmount: { $gt: 0 }, status: 'completed' };
        
        if (staff_id) {
            query.staff_id = new mongoose.Types.ObjectId(staff_id);
        }
        
        if (date) {
            query.date = date; // specific date match, e.g. today
        } else if (startDate && endDate) {
            query.date = { $gte: startDate, $lte: endDate };
        } else if (month) {
            query.date = { $regex: `^${month}` };
        }

        console.log("MongoDB Query:", JSON.stringify(query));
        const total = await Task.countDocuments(query);
        const tasks = await Task.find(query).populate('staff_id', 'name email Upload').sort({ date: -1, _id: -1 }).skip(skip).limit(limit);
        
        const report = tasks.map(t => ({
            id: t._id,
            staffName: t.staff_id?.name || 'Unknown',
            customerName: t.customer_name || 'N/A',
            customerMobile: t.customer_mobile || 'N/A',
            date: t.date,
            amount: t.paymentAmount
        }));
        res.json({ data: report, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        console.error("Error in getDetailedRevenueReport:", err);
        res.status(500).json({ error: 'Error fetching detailed revenue report' });
    }
};

const grantBonus = async (req, res) => {
    const staff_id = req.params.id;
    const { amount, reason, date } = req.body;
    try {
        const task = await Task.create({
            staff_id,
            title: reason || 'Direct Bonus',
            description: 'Direct Bonus added by Admin',
            date: date || new Date().toISOString().split('T')[0],
            type: 'additional',
            rewardAmount: amount,
            verificationStatus: 'verified',
            status: 'completed'
        });
        
        sendToUser(staff_id, 'new_task', {
            id: task._id,
            title: 'Bonus Received',
            message: `You received a bonus of ₹${amount} for: ${reason || 'Direct Bonus'}`
        });

        res.json({ success: true, task });
    } catch (err) {
        console.error("Error in grantBonus:", err);
        res.status(500).json({ error: 'Error granting bonus' });
    }
};

module.exports = {
    getStaff, createStaff, updateStaff, deleteStaff,
    getSubadmins, createSubadmin, updateSubadmin, deleteSubadmin,
    assignTask, getGroupedTasks, recordFund, getFundsSummary, paySalary,
    getAttendance, getPredefinedTasks, createPredefinedTask, updatePredefinedTask, deletePredefinedTask,
    getDashboardStats, getAdvanceRequests, getAdvanceHistory, updateAdvanceRequest,
    verifyTask, getRevenueReports, getDetailedRevenueReport, getPendingVerificationTasks, exportTasksToExcel,
    updateTaskByAdmin, deleteTaskByAdmin, getStaffMonthlyReport, grantBonus
};
