const mongoose = require('mongoose');
const PredefinedTask = require('../models/PredefinedTask');

const MONGO_URI =
    'mongodb+srv://quickservice:bJHsvuZeqLPMr6ze@cluster0.2nb1bqd.mongodb.net/officeStaffManagement_quick_service?retryWrites=true&w=majority';

const ELECTRICAL_ITEMS = [
    { title: 'Visit Charge', rate: 99, unit: '' },
    { title: 'Switch, Socket, Indicator, Regulator, Fuse', rate: 30, unit: 'P.P.' },
    { title: 'Tubelight, Ceiling Rose, Holder', rate: 50, unit: 'P.P.' },
    { title: 'Ceiling Fan Capacitor Change', rate: 50, unit: 'P.P.' },
    { title: 'Inverter Change', rate: 100, unit: '' },
    { title: 'Battery Change', rate: 100, unit: '' },
    { title: 'Inverter & Battery Combined Change', rate: 150, unit: '' },
    { title: 'New Inverter Installation (Without Wiring)', rate: 300, unit: '' },
    { title: 'New Inverter Installation (With Clipping Wiring)', rate: 600, unit: '' },
    { title: 'New Inverter Installation (With Underground Wiring)', rate: 1000, unit: '' },
    { title: 'Inverter Battery Water Installation', rate: 50, unit: '' },
    { title: 'M.C.B Single Pole (10,16,25,32,40,63A) Change', rate: 50, unit: 'P.P.' },
    { title: 'M.C.B Double Pole (16,25,32A) Change', rate: 100, unit: 'P.P.' },
    { title: 'M.C.B T.P.N (16,32,63A) Change', rate: 150, unit: 'P.P.' },
    { title: 'M.C.B Change Over (16,32,63A) Change', rate: 200, unit: 'P.P.' },
    { title: 'R.C.C.B (16,32,63A) Change', rate: 200, unit: 'P.P.' },
    { title: 'M.C.B Change Over (16,32,63A) New Fitting', rate: 350, unit: '' },
    { title: 'Ceiling Light Change', rate: 50, unit: 'P.P.' },
    { title: 'New Ceiling Fan Installation', rate: 50, unit: 'P.P.' },
    { title: 'Ceiling Fan Uninstallation and Installation', rate: 100, unit: 'P.P.' },
    { title: 'Ceiling Fan Uninstallation', rate: 50, unit: 'P.P.' },
    { title: 'Switch Board Change and Replace 12 Way', rate: 150, unit: 'P.P.' },
    { title: 'Switch Board Change 16/18 Way', rate: 200, unit: 'P.P.' },
    { title: 'Major Short Circuit', rate: 100, unit: '' },
    { title: 'Minor Short Circuit', rate: 300, unit: '' },
    { title: 'Sub Meter Installation', rate: 250, unit: '' },
    { title: 'Sub Meter Change', rate: 300, unit: '' },
    { title: 'AC Switch Change', rate: 50, unit: 'P.P.' },
    { title: 'AC Socket Change', rate: 50, unit: 'P.P.' },
    { title: 'Geyser Switch Change', rate: 50, unit: 'P.P.' },
    { title: 'Geyser Socket Change', rate: 50, unit: 'P.P.' },
    { title: 'Refrigerator Switch and Socket Change', rate: 50, unit: 'P.P.' },
    { title: 'Induction Board Change (Switch and Socket)', rate: 50, unit: 'P.P.' },
    { title: 'Mixie Board Change (Switch and Socket)', rate: 50, unit: 'P.P.' },
    { title: 'Wall Fan Installation and Uninstallation', rate: 100, unit: 'P.P.' },
    { title: 'Wall Fan Change', rate: 150, unit: 'P.P.' },
    { title: 'Adjust Fan Installation and Uninstallation', rate: 100, unit: 'P.P.' },
    { title: 'S.S Combined Change and Installation', rate: 100, unit: 'P.P.' },
    { title: 'Switch Board Repair', rate: 100, unit: '' },
    { title: 'Change Over', rate: 150, unit: '' },
    { title: 'Change Over (16,32,63A) Change Single Phase', rate: 100, unit: '' },
    { title: 'Change Over (63,300A) Change 3 Phase', rate: 300, unit: '' },
    { title: 'Change Over New Installation Single Phase (16,32,63A)', rate: 250, unit: '' },
    { title: 'Door Bell Installation (No Wiring)', rate: 100, unit: '' },
    { title: 'Change Over New Installation 3 Phase', rate: 450, unit: '' },
    { title: 'Main Switch 100A to 300A 3 Phase Change', rate: 300, unit: '' },
    { title: 'Main Switch New Installation 3 Phase', rate: 450, unit: '' },
    { title: 'Door Bell Installation With Wiring', rate: 300, unit: '' },
    { title: 'Door Bell Switch Change', rate: 50, unit: '' },
    { title: 'TV Installation (32,43,19 inch)', rate: 100, unit: '' },
    { title: 'TV Installation and Uninstallation', rate: 150, unit: '' },
    { title: 'Bheper LED Installation No Wiring', rate: 100, unit: 'P.P.' },
    { title: 'Bheper LED Installation With Wiring', rate: 200, unit: 'P.P.' },
    { title: 'Inverter Battery Pol Washing', rate: 100, unit: '' },
    { title: 'Inverter Wire Connection CP Switch', rate: 30, unit: '' },
    { title: 'Submersible Starter Capacitor Change and Z Pump Capacitor Change', rate: 100, unit: '' },
    { title: 'Submersible Starter Change', rate: 150, unit: '' },
    { title: 'Stablizer Installation', rate: 250, unit: '' },
    { title: 'Stablizer Uninstallation', rate: 100, unit: '' },
    { title: 'Bus Bar Installation 3 Phase 300A to 100A', rate: 300, unit: '' },
    { title: 'Bus Bar Uninstallation and Installation', rate: 400, unit: '' },
    { title: 'Wire Clipping Wiring Per Meter', rate: 10, unit: '' },
    { title: 'Cassing Beat or Pipe Wiring Per Feet', rate: 30, unit: '' },
    { title: 'Cassing Beat or Pipe Clipping', rate: 50, unit: 'P.P.' },
    { title: 'Wall Cutting and Pipe Fitting', rate: 22, unit: 'RF' },
    { title: 'Underground Wire Wiring', rate: 10, unit: 'SF' },
    { title: 'Fall Ceiling Wiring', rate: 10, unit: 'SF' },
    { title: 'Ceiling Fan Fasner Hanging', rate: 100, unit: 'P.P.' },
    { title: 'Hanger Drill', rate: 50, unit: 'P.P.' },
    { title: 'Grayer Installation', rate: 250, unit: '' },
    { title: 'One day 1 Electrician charge', rate: 900, unit: '' },
    { title: 'One day 2 Electrician Charge', rate: 1600, unit: '' },
    { title: 'Chhat Piping', rate: 40, unit: 'P.P.' },
    { title: 'Jhula Holder Installation', rate: 50, unit: 'P.P.' }
].map((item) => ({ ...item, itemType: 'rate', category: 'Electrical', description: '' }));

const CCTV_ITEMS = [
    { title: 'C.C. TV Installation', rate: 300, unit: 'P.C.' },
    { title: 'Camera un Installation', rate: 100, unit: 'P.C.' },
    { title: 'Camera Re Installation (w.w)', rate: 150, unit: 'P.C.' },
    { title: 'BNC and DC change', rate: 30, unit: 'P.P.' },
    { title: 'SMPS change', rate: 150, unit: '' },
    { title: 'DVR/NVR Battery change', rate: 150, unit: '' },
    { title: 'DVR/NVR Ex change', rate: 300, unit: '' },
    { title: 'DVR/NVR Adaptor change', rate: 100, unit: '' },
    { title: 'DVR/NVR HDD change', rate: 150, unit: '' },
    { title: 'C.C. TV wire change', rate: 10, unit: 'P.Mtr' },
    { title: 'Camera Service charge', rate: 150, unit: 'P.C.' }
].map((item) => ({ ...item, itemType: 'rate', category: 'CCTV', description: '' }));

const ALL_ITEMS = [...ELECTRICAL_ITEMS, ...CCTV_ITEMS];

async function seedRateList() {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    let inserted = 0;
    let updated = 0;

    // Insert in reverse order so sort({ _id: -1 }) lists Electrical #1 first
    for (const item of [...ALL_ITEMS].reverse()) {
        const existing = await PredefinedTask.findOne({
            title: item.title,
            category: item.category
        });
        if (existing) {
            existing.itemType = 'rate';
            existing.rate = item.rate;
            existing.unit = item.unit;
            await existing.save();
            updated++;
        } else {
            await PredefinedTask.create(item);
            inserted++;
        }
    }

    const total = await PredefinedTask.countDocuments();
    console.log(`Seed complete: ${inserted} inserted, ${updated} updated. Total documents: ${total}`);
    await mongoose.disconnect();
}

seedRateList().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
