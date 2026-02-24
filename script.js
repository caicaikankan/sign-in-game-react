// 全局变量
let currentClass = null;
let students = [];
let attendanceRecords = [];
let isWheelSpinning = false;
let isRolling = false;
let rollInterval = null;

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initClassForm();
    initStudentImport();
    initAttendanceStats();
    initFunCalling();
    initStudentSign();
    loadDataFromLocalStorage();
});

// 切换标签页
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            // 移除所有活动状态
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // 添加当前活动状态
            btn.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// 初始化创建课堂表单
function initClassForm() {
    const classForm = document.getElementById('classForm');
    classForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const courseName = document.getElementById('courseName').value;
        const className = document.getElementById('className').value;
        const signDuration = parseInt(document.getElementById('signDuration').value);
        
        // 生成6位签到码
        const signCode = Math.floor(100000 + Math.random() * 900000).toString();
        
        currentClass = {
            courseName,
            className,
            signDuration,
            signCode,
            createdAt: new Date().toISOString()
        };
        
        saveDataToLocalStorage();
        alert(`课堂创建成功！签到码：${signCode}`);
        
        // 生成二维码
        generateQRCode(signCode);
    });
}

// 初始化学生导入功能
function initStudentImport() {
    const manualAddBtn = document.getElementById('manualAddBtn');
    const manualAddForm = document.getElementById('manualAddForm');
    const addStudentBtn = document.getElementById('addStudentBtn');
    const fileImport = document.getElementById('fileImport');

    manualAddBtn.addEventListener('click', () => {
        manualAddForm.classList.toggle('hidden');
    });

    addStudentBtn.addEventListener('click', () => {
        const name = document.getElementById('studentName').value;
        const id = document.getElementById('studentId').value;
        
        if (name && id) {
            students.push({ name, id, attended: false, attendanceTime: null, status: '未签到' });
            renderStudentList();
            saveDataToLocalStorage();
            
            // 清空表单
            document.getElementById('studentName').value = '';
            document.getElementById('studentId').value = '';
        } else {
            alert('请填写完整的学生信息');
        }
    });

    fileImport.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const content = event.target.result;
                    if (file.name.endsWith('.csv')) {
                        // 解析CSV文件
                        const lines = content.split('\n');
                        const headers = lines[0].split(',');
                        
                        for (let i = 1; i < lines.length; i++) {
                            if (lines[i].trim() === '') continue;
                            
                            const values = lines[i].split(',');
                            if (values.length >= 2) {
                                const name = values[0].trim();
                                const id = values[1].trim();
                                
                                if (name && id) {
                                    students.push({ name, id, attended: false, attendanceTime: null, status: '未签到' });
                                }
                            }
                        }
                        
                        renderStudentList();
                        saveDataToLocalStorage();
                        alert(`成功导入${students.length}名学生`);
                    } else {
                        alert('仅支持CSV文件导入');
                    }
                } catch (error) {
                    alert('文件解析失败：' + error.message);
                }
            };
            reader.readAsText(file);
        }
    });

    // 删除名单按钮
    const clearStudentsBtn = document.getElementById('clearStudentsBtn');
    clearStudentsBtn.addEventListener('click', () => {
        if (confirm('确定要删除所有学生名单吗？')) {
            students = [];
            renderStudentList();
            saveDataToLocalStorage();
            alert('学生名单已删除');
        }
    });

    // 测试签到按钮
    const testSignBtn = document.getElementById('testSignBtn');
    testSignBtn.addEventListener('click', () => {
        if (students.length === 0) {
            alert('请先导入学生名单');
            return;
        }
        
        // 随机选取30%-70%的学生已签到
        const signCount = Math.floor(students.length * (0.3 + Math.random() * 0.4));
        const shuffledStudents = [...students].sort(() => 0.5 - Math.random());
        
        // 重置所有学生签到状态
        students.forEach(student => {
            student.attended = false;
            student.status = '未签到';
            student.attendanceTime = null;
        });
        
        // 设置部分学生为已签到
        for (let i = 0; i < signCount; i++) {
            shuffledStudents[i].attended = true;
            shuffledStudents[i].status = '已签到';
            shuffledStudents[i].attendanceTime = new Date().toISOString();
        }
        
        renderStudentList();
        updateAttendanceStats();
        saveDataToLocalStorage();
        alert(`成功设置${signCount}名学生为已签到`);
    });
}

// 渲染学生名单
function renderStudentList() {
    const studentList = document.getElementById('studentList');
    studentList.innerHTML = '';
    
    if (students.length === 0) {
        studentList.innerHTML = '<p>暂无学生信息，请添加学生</p>';
        return;
    }
    
    students.forEach((student, index) => {
        const studentItem = document.createElement('div');
        studentItem.className = 'student-item';
        studentItem.innerHTML = `
            <div>
                <strong>${student.name}</strong> (${student.id})
            </div>
            <button class="btn btn-danger btn-sm" onclick="deleteStudent(${index})">删除</button>
        `;
        studentList.appendChild(studentItem);
    });
}

// 删除学生
function deleteStudent(index) {
    students.splice(index, 1);
    renderStudentList();
    saveDataToLocalStorage();
}

// 初始化签到统计
function initAttendanceStats() {
    // 初始化统计按钮
    const totalBtn = document.getElementById('totalBtn');
    const attendedBtn = document.getElementById('attendedBtn');
    const absentBtn = document.getElementById('absentBtn');
    let currentFilter = 'all'; // 跟踪当前筛选状态
    
    totalBtn.addEventListener('click', () => {
        currentFilter = 'all';
        // 显示所有学生
        renderAttendanceList(currentFilter);
        updateActiveButton(totalBtn);
    });
    
    attendedBtn.addEventListener('click', () => {
        currentFilter = 'attended';
        // 显示已签到学生
        renderAttendanceList(currentFilter);
        updateActiveButton(attendedBtn);
    });
    
    absentBtn.addEventListener('click', () => {
        currentFilter = 'absent';
        // 显示未签到学生
        renderAttendanceList(currentFilter);
        updateActiveButton(absentBtn);
    });
    
    // 切换签到状态按钮
    let isToggleMode = false;
    document.getElementById('toggleAttendanceBtn').addEventListener('click', () => {
        isToggleMode = !isToggleMode;
        const btn = document.getElementById('toggleAttendanceBtn');
        btn.innerHTML = isToggleMode ? '✅ 切换模式已开启' : '切换签到状态';
        btn.style.backgroundColor = isToggleMode ? '#28a745' : '#ffc107';
        btn.style.color = isToggleMode ? '#fff' : '#212529';
    });
    
    // 导出数据按钮
    const exportBtn = document.getElementById('exportBtn');
    exportBtn.addEventListener('click', () => {
        if (students.length > 0) {
            const originalText = exportBtn.innerHTML;
            exportBtn.disabled = true;
            exportBtn.innerHTML = '⏳ 正在导出...';
            // 获取课程名和班级
            const courseName = document.getElementById('courseName')?.value || '课程';
            const className = document.getElementById('className')?.value || '班级';
            
            // 生成文件名：某课程-某班级-年月日
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const fileName = `${courseName}-${className}-${year}${month}${day}.txt`;
            
            // 生成文件内容
            let content = `课堂签到点名系统 - 签到数据\n`;
            content += `导出时间: ${now.toLocaleString()}\n`;
            content += `课程名: ${courseName}\n`;
            content += `班级: ${className}\n`;
            content += `总人数: ${students.length}\n`;
            content += `已签到: ${students.filter(s => s.attended).length}\n`;
            content += `未签到: ${students.filter(s => !s.attended).length}\n`;
            content += `------------------------\n`;
            
            // 点名记录
            if (callingRecord.length > 0) {
                content += `📋 点名记录\n`;
                content += `------------------------\n`;
                callingRecord.forEach(student => {
                    content += `学号: ${student.id}\n`;
                    content += `姓名: ${student.name}\n`;
                    content += `------------------------\n`;
                });
            } else {
                content += `📋 点名记录\n`;
                content += `------------------------\n`;
                content += `暂无点名记录\n`;
                content += `------------------------\n`;
            }
            
            // 学生列表
            content += `👥 学生列表\n`;
            content += `------------------------\n`;
            students.forEach(student => {
                content += `学号: ${student.id}\n`;
                content += `姓名: ${student.name}\n`;
                content += `性别: ${student.gender}\n`;
                content += `状态: ${student.attended ? '已签到' : '未签到'}\n`;
                if (student.attended && student.attendanceTime) {
                    content += `签到时间: ${new Date(student.attendanceTime).toLocaleString()}\n`;
                }
                content += `------------------------\n`;
            });
            
            // 尝试通过本地服务器保存文件
            fetch('http://localhost:3000/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: fileName, content: content })
            })
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error('Local server not available');
            })
            .then(data => {
                alert(`数据已成功保存到项目文件夹：\n${fileName}`);
                playSound('success');
            })
            .catch(error => {
                console.log('本地服务器未启动，使用浏览器下载方式', error);
                // 降级方案：创建并下载文件
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                a.click();
                URL.revokeObjectURL(url);
                
                // 仅在浏览器下载时显示此提示，避免重复提示
                alert('数据导出成功！');
                playSound('success');
            })
            .finally(() => {
                exportBtn.disabled = false;
                exportBtn.innerHTML = originalText;
            });
        } else {
            alert('没有数据可导出');
        }
    });
    
    // 为学生列表项添加点击事件
    document.getElementById('attendanceList').addEventListener('click', (e) => {
        if (isToggleMode) {
            // 查找包含data-id属性的元素
            const target = e.target.closest('[data-id]');
            if (target) {
                const studentId = target.dataset.id;
                const student = students.find(s => s.id === studentId);
                if (student) {
                    student.attended = !student.attended;
                    student.status = student.attended ? '已签到' : '未签到';
                    student.attendanceTime = student.attended ? new Date().toISOString() : null;
                    renderAttendanceList(currentFilter);
                    saveDataToLocalStorage();
                    playSound('success');
                }
            }
        }
    });
    
    // 实时更新统计信息并保持当前筛选状态
    setInterval(() => {
        updateAttendanceStats();
        renderAttendanceList(currentFilter);
    }, 1000);
    
    // 默认显示所有学生
    updateActiveButton(totalBtn);
    renderAttendanceList(currentFilter);
}

// 更新活动按钮状态
function updateActiveButton(activeBtn) {
    const statBtns = document.querySelectorAll('.stat-btn');
    statBtns.forEach(btn => btn.classList.remove('active'));
    activeBtn.classList.add('active');
}

// 更新签到统计
function updateAttendanceStats() {
    const totalStudents = students.length;
    const attendedStudents = students.filter(s => s.attended).length;
    const absentStudents = totalStudents - attendedStudents;
    
    document.getElementById('totalStudents').textContent = totalStudents;
    document.getElementById('attendedStudents').textContent = attendedStudents;
    document.getElementById('absentStudents').textContent = absentStudents;
    
    renderAttendanceList();
}

// 渲染签到列表
function renderAttendanceList(filter = 'all') {
    const attendanceList = document.getElementById('attendanceList');
    attendanceList.innerHTML = '';
    
    let filteredStudents = students;
    
    if (filter === 'attended') {
        filteredStudents = students.filter(student => student.attended);
    } else if (filter === 'absent') {
        filteredStudents = students.filter(student => !student.attended);
    }
    
    if (filteredStudents.length === 0) {
        attendanceList.innerHTML = `<p>暂无${filter === 'attended' ? '已签到' : filter === 'absent' ? '未签到' : ''}学生信息</p>`;
        return;
    }
    
    filteredStudents.forEach(student => {
        const attendanceItem = document.createElement('div');
        attendanceItem.className = 'attendance-item';
        attendanceItem.dataset.id = student.id;
        attendanceItem.innerHTML = `
            <div>
                <strong>${student.name}</strong> (${student.id})
            </div>
            <div>
                <span class="status ${student.status}">${student.status}</span>
                ${student.attendanceTime ? `<span class="time">${new Date(student.attendanceTime).toLocaleTimeString()}</span>` : ''}
            </div>
        `;
        attendanceList.appendChild(attendanceItem);
    });
    
    // 保存当前筛选状态
    currentFilter = filter;
}

// 初始化趣味点名功能
function initFunCalling() {
    const luckyWheelBtn = document.getElementById('luckyWheelBtn');
    const randomRollBtn = document.getElementById('randomRollBtn');
    const groupDrawBtn = document.getElementById('groupDrawBtn');

    luckyWheelBtn.addEventListener('click', () => {
        document.getElementById('luckyWheel').classList.toggle('hidden');
    });

    randomRollBtn.addEventListener('click', () => {
        document.getElementById('randomRoll').classList.add('hidden');
        document.getElementById('blindBox').classList.toggle('hidden');
        // 初始化盲盒点名
        initBlindBox();
    });

    groupDrawBtn.addEventListener('click', () => {
        document.getElementById('groupDraw').classList.toggle('hidden');
    });

    initLuckyWheel();
    initRandomRoll();
    initGroupDraw();
}

// 初始化随机抽取机制
function initLuckyWheel() {
    const startWheelBtn = document.getElementById('startWheelBtn');
    const stopWheelBtn = document.getElementById('stopWheelBtn');
    const canvas = document.getElementById('wheelCanvas');
    const ctx = canvas.getContext('2d');
    let isRolling = false;
    let rollInterval = null;
    let currentIndex = 0;

    // 绘制抽取界面
    function drawRoll() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        
        // 绘制背景
        ctx.beginPath();
        ctx.rect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f8f9fa';
        ctx.fill();
        
        // 绘制边框
        ctx.beginPath();
        ctx.rect(20, 20, canvas.width - 40, canvas.height - 40);
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 5;
        ctx.stroke();
        
        // 获取已签到的学生
        const attendedStudents = students.filter(student => student.attended);
        const displayStudents = attendedStudents.length > 0 ? attendedStudents : students;
        
        // 绘制当前学生
        if (displayStudents.length > 0) {
            const student = displayStudents[currentIndex];
            
            // 绘制学生信息
        ctx.fillStyle = '#667eea';
        ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "HarmonyOS Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(student.name, centerX, centerY - 20);
        
        ctx.font = '18px -apple-system, BlinkMacSystemFont, "HarmonyOS Sans", sans-serif';
        ctx.fillText(student.id, centerX, centerY + 20);
    }
}

startWheelBtn.addEventListener('click', () => {
        if (!isRolling && students.length > 0) {
            isRolling = true;
            
            // 快速滚动学生
            rollInterval = setInterval(() => {
                const attendedStudents = students.filter(student => student.attended);
                const displayStudents = attendedStudents.length > 0 ? attendedStudents : students;
                
                currentIndex = (currentIndex + 1) % displayStudents.length;
                drawRoll();
            }, 100);
        }
    });

    stopWheelBtn.addEventListener('click', () => {
        if (isRolling) {
            isRolling = false;
            clearInterval(rollInterval);
            
            const attendedStudents = students.filter(student => student.attended);
            const displayStudents = attendedStudents.length > 0 ? attendedStudents : students;
            const selectedStudent = displayStudents[currentIndex];
            
            // 绘制选中效果
                ctx.font = 'bold 24px Microsoft YaHei';
                ctx.fillStyle = '#FF6B6B';
                ctx.textAlign = 'center';
                ctx.fillText(`恭喜：${selectedStudent.name}`, canvas.width / 2, canvas.height / 2 + 80);
                
                // 添加到点名记录
                addToCallingRecord(selectedStudent);
                
                alert(`选中学生：${selectedStudent.name} (${selectedStudent.id})`);
                playSound('success');
        }
    });

    // 初始绘制
    drawRoll();
}

// 点名记录
    let callingRecord = [];
    
    // 添加点名记录
    function addToCallingRecord(student) {
        // 检查是否已存在
        const exists = callingRecord.some(item => item.id === student.id);
        if (!exists) {
            callingRecord.push({ id: student.id, name: student.name });
            renderCallingRecord();
        }
    }
    
    // 导出点名记录
    function exportCallingRecord() {
        return callingRecord;
    }
    
    // 渲染点名记录
    function renderCallingRecord() {
        const recordList = document.getElementById('recordList');
        recordList.innerHTML = callingRecord.map(student => `
            <div class="record-item">
                ${student.name} (${student.id})
            </div>
        `).join('');
    }
    
    // 清除点名记录
    document.getElementById('clearRecordBtn').addEventListener('click', () => {
        callingRecord = [];
        renderCallingRecord();
    });
    
    // 初始化盲盒点名
    function initBlindBox() {
        const box1 = document.getElementById('box1');
        const box2 = document.getElementById('box2');
        const box3 = document.getElementById('box3');
        const blindBoxResult = document.getElementById('blindBoxResult');
        
        // 从签到学生中随机选择3个
        const attendedStudents = students.filter(student => student.attended);
        const displayStudents = attendedStudents.length > 0 ? attendedStudents : students;
        
        if (displayStudents.length >= 3) {
            // 随机选择3个学生
            const shuffled = [...displayStudents].sort(() => 0.5 - Math.random());
            const selectedStudents = shuffled.slice(0, 3);
            
            // 为每个盲盒绑定点击事件
            const boxes = [box1, box2, box3];
            boxes.forEach((box, index) => {
                box.onclick = () => {
                    // 添加打开动画
                    box.classList.add('open');
                    
                    // 显示结果
                    const student = selectedStudents[index];
                    blindBoxResult.innerHTML = `
                        <h3>🎉 恭喜！</h3>
                        <p>姓名：${student.name}</p>
                        <p>学号：${student.id}</p>
                    `;
                    blindBoxResult.classList.remove('hidden');
                    
                    // 添加到点名记录
                    addToCallingRecord(student);
                    
                    alert(`选中学生：${student.name} (${student.id})`);
                    playSound('success');
                };
            });
        }
    }

// 初始化随机滚动点名
function initRandomRoll() {
    const startRollBtn = document.getElementById('startRollBtn');
    const stopRollBtn = document.getElementById('stopRollBtn');
    const rollSpeed = document.getElementById('rollSpeed');
    const rollingName = document.getElementById('rollingName');

    startRollBtn.addEventListener('click', () => {
        if (!isRolling && students.length > 0) {
            isRolling = true;
            const speed = 11 - parseInt(rollSpeed.value); // 速度范围1-10，值越大滚动越快
            
            rollInterval = setInterval(() => {
                const randomIndex = Math.floor(Math.random() * students.length);
                rollingName.textContent = students[randomIndex].name;
            }, speed * 100);
        }
    });

    stopRollBtn.addEventListener('click', () => {
        if (isRolling) {
            isRolling = false;
            clearInterval(rollInterval);
            const selectedName = rollingName.textContent;
            const selectedStudent = students.find(s => s.name === selectedName);
            alert(`选中学生：${selectedName}`);
            // 添加到点名记录
            if (selectedStudent) {
                addToCallingRecord(selectedStudent);
            }
            playSound('success');
        }
    });
}

// 初始化分组抽签
function initGroupDraw() {
    const createGroupsBtn = document.getElementById('createGroupsBtn');
    const drawGroupBtn = document.getElementById('drawGroupBtn');
    let currentGroups = [];

    createGroupsBtn.addEventListener('click', () => {
        if (students.length > 0) {
            // 计算组的数量：总人数除以十取整
            const groupCount = Math.max(1, Math.floor(students.length / 10));
            const groupSize = Math.ceil(students.length / groupCount);
            const shuffledStudents = [...students].sort(() => 0.5 - Math.random());
            const groups = [];
            
            for (let i = 0; i < groupCount; i++) {
                const start = i * groupSize;
                const end = Math.min((i + 1) * groupSize, students.length);
                const groupStudents = shuffledStudents.slice(start, end);
                groups.push(groupStudents);
            }
            
            currentGroups = groups;
            renderGroups(groups);
            saveDataToLocalStorage();
        } else {
            alert('请先添加学生');
        }
    });

    drawGroupBtn.addEventListener('click', () => {
        if (currentGroups.length > 0) {
            const randomGroup = Math.floor(Math.random() * currentGroups.length);
            alert(`抽取到第${randomGroup + 1}组`);
            playSound('success');
            
            // 将抽中组的所有学生添加到点名记录
            currentGroups[randomGroup].forEach(student => {
                addToCallingRecord(student);
            });
            
            // 高亮显示选中的组
            const groupItems = document.querySelectorAll('.group-item');
            groupItems.forEach((item, index) => {
                if (index === randomGroup) {
                    item.style.backgroundColor = '#667eea';
                    item.style.color = '#fff';
                } else {
                    item.style.backgroundColor = '#fff';
                    item.style.color = '#333';
                }
            });
        } else {
            alert('请先创建分组');
        }
    });
}

// 渲染分组
function renderGroups(groups) {
    const groupList = document.getElementById('groupList');
    groupList.innerHTML = '';
    
    groups.forEach((group, index) => {
        const groupItem = document.createElement('div');
        groupItem.className = 'group-item';
        groupItem.innerHTML = `
            <div>
                <strong>第${index + 1}组</strong>
            </div>
            <div>
                ${group.map(student => student.name).join(', ')}
            </div>
        `;
        groupList.appendChild(groupItem);
    });
}

// 初始化学生签到功能
function initStudentSign() {
    const signBtn = document.getElementById('signBtn');
    signBtn.addEventListener('click', () => {
        const signCode = document.getElementById('signCode').value;
        
        if (currentClass && signCode === currentClass.signCode) {
            // 简化处理，实际需要验证学生身份
            const signResult = document.getElementById('signResult');
            signResult.textContent = '今日打卡成功✨';
            signResult.classList.remove('hidden');
            playSound('ding');
            
            // 模拟签到成功
            if (students.length > 0) {
                const randomStudent = students[Math.floor(Math.random() * students.length)];
                randomStudent.attended = true;
                randomStudent.attendanceTime = new Date().toISOString();
                randomStudent.status = '已签到';
                saveDataToLocalStorage();
            }
            
            setTimeout(() => {
                signResult.classList.add('hidden');
            }, 3000);
        } else {
            alert('签到码错误，请重新输入');
        }
    });
}

// 生成二维码
function generateQRCode(text) {
    const qrcodeDiv = document.getElementById('qrcode');
    qrcodeDiv.innerHTML = ''; // 清空之前的内容
    
    try {
        new QRCode(qrcodeDiv, {
            text: text,
            width: 128,
            height: 128,
            colorDark : "#000000",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });
        
        // 添加文本显示
        const textDiv = document.createElement('p');
        textDiv.textContent = `签到码：${text}`;
        textDiv.style.marginTop = '10px';
        textDiv.style.fontWeight = 'bold';
        qrcodeDiv.appendChild(textDiv);
    } catch (e) {
        console.error('QRCode生成失败:', e);
        qrcodeDiv.innerHTML = `<p>签到码：${text}</p><p style="color:red;font-size:12px">二维码生成失败，请检查网络或刷新页面</p>`;
    }
}

// 播放音效
function playSound(type) {
    if ('speechSynthesis' in window) {
        let text = '';
        if (type === 'ding') {
            text = '签到成功';
        } else if (type === 'success') {
            text = '恭喜中奖';
        }
        
        if (text) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.2; // 语速稍快
            utterance.pitch = 1.1; // 音调稍高
            window.speechSynthesis.speak(utterance);
        }
    } else {
        console.log('浏览器不支持语音合成');
    }
}

// 保存数据到LocalStorage
function saveDataToLocalStorage() {
    localStorage.setItem('currentClass', JSON.stringify(currentClass));
    localStorage.setItem('students', JSON.stringify(students));
    localStorage.setItem('attendanceRecords', JSON.stringify(attendanceRecords));
}

// 从LocalStorage加载数据
function loadDataFromLocalStorage() {
    const savedClass = localStorage.getItem('currentClass');
    const savedStudents = localStorage.getItem('students');
    const savedAttendance = localStorage.getItem('attendanceRecords');
    
    if (savedClass) {
        currentClass = JSON.parse(savedClass);
    }
    
    if (savedStudents) {
        students = JSON.parse(savedStudents);
        renderStudentList();
    }
    
    if (savedAttendance) {
        attendanceRecords = JSON.parse(savedAttendance);
    }
}

// 导出考勤记录
function exportAttendance() {
    // 这里简化处理，实际需要生成Excel文件
    alert('导出考勤记录功能需要额外的库支持');
}