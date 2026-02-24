const puppeteer = require('puppeteer');
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');

(async () => {
  console.log('🚀 开始准备录制演示视频...');
  
  try {
    const browser = await puppeteer.launch({
      headless: false, // 使用有头模式以确保渲染正确
      args: ['--window-size=1280,720', '--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: {
        width: 1280,
        height: 720
      }
    });

    const page = await browser.newPage();
    const recorder = new PuppeteerScreenRecorder(page, {
        fps: 30,
        videoFrame: {
            width: 1280,
            height: 720
        }
    });

    console.log('🌐 打开页面...');
    // 确保 server.js 正在运行，或者直接打开文件
    // 为了保险起见，我们假设 server.js 在 3000 端口运行
    // 使用 encodeURI 确保 URL 正确编码
    const url = 'http://localhost:3000/签到点名系统v3.html';
    const encodedUrl = encodeURI(url);
    console.log(`正在访问: ${encodedUrl}`);
    
    await page.goto(encodedUrl, { waitUntil: 'networkidle0' });

    console.log('🎥 开始录制...');
    await recorder.start('./demo_v3.mp4');

    console.log('▶️ 注入并执行演示脚本...');
    // 读取 demo.js 内容并注入
    const fs = require('fs');
    const demoScriptContent = fs.readFileSync('./demo.js', 'utf8');
    
    await page.evaluate((scriptContent) => {
        // 动态执行 demo.js 内容
        const script = document.createElement('script');
        script.textContent = scriptContent;
        document.body.appendChild(script);
    }, demoScriptContent);

    // 等待脚本加载（虽然直接 append 是同步的，但为了保险）
    await new Promise(r => setTimeout(r, 500));

    // 执行 runDemo
    // 注意：这里我们不使用 await page.evaluate 返回 promise，
    // 而是让 runDemo 在页面内异步执行，我们在 Node.js 端控制总时长
    await page.evaluate(() => {
        if (typeof runDemo === 'function') {
            runDemo(); // 不返回 promise
        } else {
            console.error('runDemo function not found!');
        }
    });

    // 录制固定时长：43秒
    console.log('⏳ 录制中，将在 43秒 后停止...');
    await new Promise(resolve => setTimeout(resolve, 43000));

    console.log('⏹️ 停止录制...');
    await recorder.stop();
    await browser.close();

    console.log('✅ 视频生成成功: demo_v3.mp4');
  } catch (error) {
    console.error('❌ 录制失败:', error);
  }
})();
