/**
 * 自动演示脚本
 * 用于展示系统核心功能，时长约30秒
 */

async function runDemo() {
    const demoBtn = document.getElementById('startDemoBtn');
    if (demoBtn) {
        demoBtn.disabled = true;
        demoBtn.innerHTML = '🎥 演示中...';
    }
    
    // 辅助函数：等待
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    // 辅助函数：高亮元素
    const highlight = async (selector) => {
        const el = document.querySelector(selector);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const originalTransition = el.style.transition;
            const originalBoxShadow = el.style.boxShadow;
            const originalTransform = el.style.transform;
            
            el.style.transition = 'all 0.5s ease';
            el.style.boxShadow = '0 0 0 4px rgba(255, 59, 48, 0.6), 0 0 20px rgba(255, 59, 48, 0.4)';
            el.style.transform = 'scale(1.02)';
            
            await wait(1000);
            
            el.style.boxShadow = originalBoxShadow;
            el.style.transform = originalTransform;
            el.style.transition = originalTransition;
        }
        return el;
    };

    // 辅助函数：模拟点击
    const click = async (id) => {
        const el = document.getElementById(id);
        if (el) {
            await highlight('#' + id);
            el.click();
            await wait(800);
        }
    };

    // 辅助函数：模拟输入
    const type = async (id, text) => {
        const el = document.getElementById(id);
        if (el) {
            await highlight('#' + id);
            el.value = '';
            for (let char of text) {
                el.value += char;
                await wait(50);
            }
            // 触发 input 事件以确保任何绑定生效
            el.dispatchEvent(new Event('input'));
            await wait(500);
        }
    };

    // 辅助函数：显示提示
    const showToast = (message) => {
        const toast = document.createElement('div');
        toast.className = 'demo-toast';
        toast.innerText = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    };

    try {
        // === 场景 1: 界面展示 ===
        showToast('✨ 亮点1: 极简 Apple 风格设计');
        await wait(2000);

        // === 场景 2: 创建课堂 ===
        showToast('🚀 亮点2: 快速创建课堂');
        await type('courseName', '高等数学');
        await type('className', '2024级1班');
        await click('classForm'); // 聚焦一下表单
        // 找到提交按钮并点击（因为它是 type="submit"）
        const submitBtn = document.querySelector('#classForm button[type="submit"]');
        if (submitBtn) {
            await highlight('#classForm button[type="submit"]');
            submitBtn.click();
        }
        await wait(1500);

        // === 场景 3: 导入与签到 ===
        showToast('👥 亮点3: 自动导入名单 & 随机签到');
        
        // 模拟点击文件导入按钮（视觉效果）
        const fileImportBtn = document.querySelector('label[for="fileImport"]');
        if (fileImportBtn) {
            await highlight('label[for="fileImport"]');
        } else {
             // 如果没有label，尝试高亮input
             await highlight('#fileImport');
        }

        showToast('📂 正在读取 students.csv ...');
        await wait(1000);

        try {
            // 自动读取并解析 CSV
            const response = await fetch('./students.csv');
            if (response.ok) {
                const text = await response.text();
                const lines = text.split('\n');
                let count = 0;
                
                // 清空现有学生（可选，为了演示效果）
                if (typeof students !== 'undefined') {
                    students = []; 
                }

                for (let i = 1; i < lines.length; i++) {
                    if (lines[i].trim() === '') continue;
                    const values = lines[i].split(',');
                    if (values.length >= 2) {
                        const name = values[0].trim();
                        const id = values[1].trim();
                        if (name && id) {
                            students.push({ name, id, attended: false, attendanceTime: null, status: '未签到' });
                            count++;
                        }
                    }
                }
                
                // 更新界面
                if (typeof renderStudentList === 'function') renderStudentList();
                if (typeof saveDataToLocalStorage === 'function') saveDataToLocalStorage();
                
                showToast(`✅ 成功导入 ${count} 名学生`);
                await wait(1500);
            } else {
                showToast('❌ 读取 CSV 失败，使用测试数据');
                await click('testSignBtn'); // 降级方案
            }
        } catch (e) {
            console.error('Auto import failed:', e);
            showToast('❌ 自动导入出错');
        }

        // 测试签到（随机生成）
        showToast('🎲 随机生成签到状态');
        await click('testSignBtn'); 
        await wait(1500);

        // === 场景 4: 趣味点名 ===
        showToast('🎉 亮点4: 丝滑的趣味点名');
        const wheelSection = document.querySelector('.fun-calling');
        if (wheelSection) wheelSection.scrollIntoView({ behavior: 'smooth' });
        await wait(1000);
        
        await click('luckyWheelBtn'); // 展开转盘
        await wait(1000);
        await click('startWheelBtn'); // 开始旋转
        await wait(3000); // 转3秒
        await click('stopWheelBtn'); // 停止
        await wait(2000); // 展示结果

        // === 场景 5: 数据导出 ===
        showToast('📤 亮点5: 本地文件直接导出');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        await wait(1000);
        await click('exportBtn');
        await wait(3000);

        showToast('✅ 演示结束！');

    } catch (e) {
        console.error('Demo error:', e);
    } finally {
        if (demoBtn) {
            demoBtn.disabled = false;
            demoBtn.innerHTML = '▶️ 播放 30秒演示';
        }
    }
}
