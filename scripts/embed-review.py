import json
import re
from pathlib import Path

repo = Path(__file__).resolve().parents[1]
page = repo / 'dist/index.html'
html = page.read_text()
view = (repo / 'review-view.html').read_text().rstrip()
html, count = re.subn(r'      <section id="view-review"[\s\S]*?(?=      <section id="view-profile")', lambda _: view+'\n', html)
assert count == 1
style = '<style id="review-styles">\n'+(repo/'review.css').read_text()+'</style>'
if 'id="review-styles"' in html:
    html, count = re.subn(r'<style id="review-styles">[\s\S]*?</style>', lambda _: style, html)
    assert count == 1
else:
    assert html.count('</head>') == 1
    html = html.replace('</head>', style+'\n</head>')
bank = json.loads((repo/'review-bank.json').read_text())
payload = json.dumps(bank, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
data = '<script type="application/json" id="review-bank-data">'+payload+'</script>'
if 'id="review-bank-data"' in html:
    html, count = re.subn(r'<script type="application/json" id="review-bank-data">[\s\S]*?</script>', lambda _: data, html)
    assert count == 1
else:
    assert html.count('  <template id="timeline-template">') == 1
    html = html.replace('  <template id="timeline-template">', '  '+data+'\n  <template id="timeline-template">')
runtime = '''
  const language=document.getElementById('language-select');
  const reviewApp=initializeVNTTReview({
    stages:periods,
    sources:historicalReview.sources,
    getReadingScope(){const state=timelineStates[currentPage];return {stage:currentPage,period:periods[currentPage].subperiods.indexOf(state.mapSubperiod)};},
    onRead(question){
      const index=question.stage,subperiod=periods[index].subperiods[question.subperiod];
      const year=Math.max(periods[index].min,subperiod.start);
      showPage(index);
      renderSelection(index,recordIndexForYear(periods[index].records,year,subperiod),year,subperiod);
      dismissSidebar();
      timelineStates[index].root.querySelector('.period-overview').scrollIntoView({block:'start',behavior:'smooth'});
    },
    onProgress(summary,canSave){updateProgress(summary,canSave);},
    onNavigation(phase){if(phase==='before')navigation?.prepare();else navigation?.queue();},
    onDiscovery(host,context){discoveries?.setContext(host,context);}
  });
  function updateProgress(summary=reviewApp.stats(),canSave=reviewApp.storageAvailable()){
    document.getElementById('profile-progress').textContent=language.value==='en'
      ? `${summary.attempts} completed sessions · ${summary.correct}/${summary.answered} fully correct questions · ${summary.wrong} to review`
      : `Đã hoàn thành ${summary.attempts} lượt · Hoàn toàn đúng ${summary.correct}/${summary.answered} câu · Cần củng cố ${summary.wrong} câu`;
    document.querySelector('[data-template-id="profile-note"]').textContent=canSave
      ? 'Lưu tối đa 20 lượt gần nhất trên trình duyệt này. Kết quả chưa đồng bộ giữa các thiết bị; có thể mất khi xóa dữ liệu trình duyệt.'
      : 'Trình duyệt hiện không lưu được kết quả. Bạn vẫn có thể làm bài trong lần mở này.';
  }
'''
code = '  /* VNTT_REVIEW_START */\n'+(repo/'review-app.js').read_text()+runtime+'  /* VNTT_REVIEW_END */\n'
if '/* VNTT_REVIEW_START */' in html:
    html, count = re.subn(r'  /\* VNTT_REVIEW_START \*/[\s\S]*?  /\* VNTT_REVIEW_END \*/\n', lambda _: code, html)
else:
    html, count = re.subn(r'  const quiz=\[[\s\S]*?(?=  const navTranslations=)', lambda _: code, html)
assert count == 1
html = html.replace('Theo dõi kết quả ôn tập trong lần truy cập hiện tại.', 'Theo dõi các lượt ôn tập đã hoàn thành và những phần cần củng cố.')
page.write_text(html)
print('Embedded review screens, styling, runtime and', len(bank['questions']), 'source-backed questions.')
