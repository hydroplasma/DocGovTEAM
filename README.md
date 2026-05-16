# T.E.M.P. Framework (DocGovTEAM)

T.E.M.P. Framework (Template, Extraction, Management, Production) เป็นระบบจัดการเอกสารราชการไทยอัจฉริยะที่ใช้ AI ในการช่วยวิเคราะห์ สกัดข้อมูล และสร้างเอกสารตามมาตรฐานราชการ

## คุณสมบัติหลัก

- **Module T (Template)**: จัดการเทมเพลตเอกสารราชการ พร้อมระบบตรวจจับ Placeholder อัตโนมัติด้วย AI
- **Module E (Extraction)**: สกัดข้อมูลสำคัญจากไฟล์ PDF และ DOCX (วันที่, เลขที่เอกสาร, ผู้รับ, ผู้ส่ง, สาระสำคัญ)
- **Module M (Management)**: ระบบจัดเก็บและค้นหาเอกสารขั้นสูง
- **Module P (Production)**: สร้างเอกสารใหม่จากเทมเพลตและข้อมูลที่สกัดได้
- **Workflow & Approval**: ระบบอนุมัติเอกสารตามลำดับชั้น

## เทคโนโลยีที่ใช้

- **Frontend**: React, TypeScript, TailwindCSS, Lucide React, Shadcn UI
- **Backend**: Node.js, Express, tRPC
- **Database**: MySQL (Drizzle ORM)
- **AI**: Gemini 2.5 Flash (via Forge API)
- **Storage**: S3 (via Forge API)
- **File Parsing**: Python (pypdf, python-docx)

## การติดตั้งและใช้งาน

### สิ่งที่ต้องเตรียม
- Node.js 22+
- Python 3.11+
- MySQL Database

### ขั้นตอนการติดตั้ง
1. ติดตั้ง dependencies:
   ```bash
   pnpm install
   pip install pypdf python-docx
   ```
2. ตั้งค่า Environment Variables ในไฟล์ `.env`
3. รันโปรเจกต์ในโหมดพัฒนา:
   ```bash
   pnpm dev
   ```

## เวอร์ชันปัจจุบัน
1.0.2

## ผู้พัฒนา
Manus AI & DocGovTEAM
