(async function autoAnswerQuizFast() {
  const CONCURRENCY = 8; // Số câu chạy cùng lúc (có thể tăng lên 8–10 nếu mạng & web phản hồi nhanh)
  window.STOP_AUTO = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const normalizeText = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();

  function isAlreadyPassed(container) {
    const m = (container.innerText || '').match(/đạt\s+(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*điểm/i);
    if (!m) return false;
    const score = parseFloat(m[1].replace(',', '.'));
    const maxScore = parseFloat(m[2].replace(',', '.'));
    return maxScore > 0 && score >= maxScore;
  }

  function findButtonByText(container, targetText) {
    const candidates = Array.from(
      container.querySelectorAll('button, a, input[type="submit"], [role="button"], span, div')
    );
    const match = candidates.find((el) => {
      const text = normalizeText(el.textContent || el.value);
      if (text !== targetText) return false;
      return !Array.from(el.children).some(
        (c) => normalizeText(c.textContent || c.value) === targetText
      );
    });
    return match ? (match.closest('button, a, [role="button"]') || match) : null;
  }

  function findQuestionContainers() {
    const showAnsBtns = Array.from(
      document.querySelectorAll('button, a, [role="button"], span, div')
    ).filter((el) => {
      if (normalizeText(el.textContent) !== 'xem đáp án') return false;
      return !Array.from(el.children).some((c) => normalizeText(c.textContent) === 'xem đáp án');
    });

    const containers = new Set();
    for (const btn of showAnsBtns) {
      let cur = btn.parentElement;
      while (cur && cur !== document.body) {
        const hasInputs = cur.querySelectorAll('input[type="radio"], input[type="checkbox"]').length > 0;
        const submitBtns = Array.from(
          cur.querySelectorAll('button, a, input[type="submit"], [role="button"]')
        ).filter((el) => normalizeText(el.textContent || el.value) === 'gửi');

        if (hasInputs && submitBtns.length === 1) {
          containers.add(cur);
          break;
        }
        if (submitBtns.length > 1) break;
        cur = cur.parentElement;
      }
    }
    return Array.from(containers);
  }

  function getOptionRow(input, container) {
    let row = input;
    while (row.parentElement && row.parentElement !== container) {
      const parentInputs = row.parentElement.querySelectorAll('input[type="radio"], input[type="checkbox"]');
      if (parentInputs.length === 1) {
        row = row.parentElement;
      } else {
        break;
      }
    }
    return row;
  }

  function detectCorrectInputs(container, inputs, beforeSnapshots) {
    const rows = inputs.map((inp) => getOptionRow(inp, container));

    const byNewElement = [];
    rows.forEach((row, idx) => {
      const snap = beforeSnapshots[idx];
      const hasAddedIcon =
        row.querySelectorAll('svg, img, i').length > snap.iconCount ||
        row.querySelectorAll('*').length > snap.childCount;
      const hasCorrectHint =
        /correct|success|check|right|✓|✔/i.test(row.outerHTML) &&
        !/correct|success|check|right|✓|✔/i.test(snap.html);

      if (hasAddedIcon || hasCorrectHint) byNewElement.push(inputs[idx]);
    });
    if (byNewElement.length > 0 && byNewElement.length < inputs.length) return byNewElement;

    const byDiff = [];
    rows.forEach((row, idx) => {
      if (row.outerHTML !== beforeSnapshots[idx].html) byDiff.push(inputs[idx]);
    });
    if (byDiff.length > 0 && byDiff.length < inputs.length) return byDiff;

    const fullText = container.innerText || '';
    const match = fullText.match(/Đáp án đúng\s*:\s*[“"']([^”"']+)[”"']/i);
    if (match && match[1]) {
      const answerText = normalizeText(match[1]);
      const matched = [];
      rows.forEach((row, idx) => {
        if (normalizeText(row.innerText).includes(answerText)) matched.push(inputs[idx]);
      });
      if (matched.length > 0) return matched;
    }

    const iconCounts = rows.map((r) => r.querySelectorAll('svg, img, i').length);
    const minIcons = Math.min(...iconCounts);
    const extraIconInputs = inputs.filter((_, idx) => iconCounts[idx] > minIcons);
    if (extraIconInputs.length > 0 && extraIconInputs.length < inputs.length) return extraIconInputs;

    return [];
  }

  const allContainers = findQuestionContainers();
  const pending = allContainers.filter((c) => !isAlreadyPassed(c));
  const skippedCount = allContainers.length - pending.length;

  if (pending.length === 0) {
    console.log(`🎉 Toàn bộ ${allContainers.length} câu trên trang đều đã hoàn thành!`);
    return;
  }

  console.log(`⚡ Bắt đầu chạy song song ${CONCURRENCY} luồng cho ${pending.length} câu chưa làm (bỏ qua ${skippedCount} câu đã xong)...`);

  let nextIdx = 0;
  let doneCount = 0;
  let failedCount = 0;

  async function processOne(container, order) {
    const title = (container.innerText || '').split('\n')[0] || `Câu #${order}`;
    const inputs = Array.from(container.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
    const showAnsBtn = findButtonByText(container, 'xem đáp án');
    const submitBtn = findButtonByText(container, 'gửi');

    if (!showAnsBtn || !submitBtn || inputs.length === 0) {
      failedCount++;
      return;
    }

    const beforeSnapshots = inputs.map((inp) => {
      const row = getOptionRow(inp, container);
      return {
        html: row.outerHTML,
        childCount: row.querySelectorAll('*').length,
        iconCount: row.querySelectorAll('svg, img, i').length,
      };
    });

    // 1. Bấm "Xem đáp án" và kiểm tra mỗi 50ms thay vì 200ms
    showAnsBtn.click();
    let correctInputs = [];
    for (let attempt = 0; attempt < 60; attempt++) {
      await sleep(50);
      correctInputs = detectCorrectInputs(container, inputs, beforeSnapshots);
      if (correctInputs.length > 0) break;
    }

    if (correctInputs.length === 0) {
      console.warn(`❌ Không bắt được đáp án: ${title}`);
      failedCount++;
      return;
    }

    // 2. Chọn đáp án đúng
    for (const inp of correctInputs) {
      if (!inp.checked) {
        inp.click();
        if (!inp.checked) {
          const target = inp.closest('label') || getOptionRow(inp, container);
          target.click();
        }
      }
    }

    // 3. Chờ nút "Gửi" sáng lên rồi bấm ngay
    let freshSubmitBtn = findButtonByText(container, 'gửi') || submitBtn;
    for (let w = 0; w < 20; w++) {
      if (!freshSubmitBtn.disabled) break;
      await sleep(30);
      freshSubmitBtn = findButtonByText(container, 'gửi') || submitBtn;
    }
    freshSubmitBtn.click();

    // 4. Xác nhận máy chủ đã lưu điểm
    for (let wait = 0; wait < 60; wait++) {
      await sleep(50);
      if (isAlreadyPassed(container)) {
        doneCount++;
        console.log(`✔️ [${doneCount}/${pending.length}] Xong: ${title}`);
        return;
      }
    }

    console.warn(`⚠️ Chưa thấy xác nhận điểm (có thể chạy lại sau): ${title}`);
    failedCount++;
  }

  async function worker() {
    while (!window.STOP_AUTO) {
      const idx = nextIdx++;
      if (idx >= pending.length) break;
      await processOne(pending[idx], idx + 1);
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker());
  await Promise.all(workers);

  console.log(`🏁 Hoàn tất! Xong: ${doneCount} | Bỏ qua: ${skippedCount} | Chưa xong/Lỗi: ${failedCount}`);
})();