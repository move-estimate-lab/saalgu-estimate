import { describe, expect, it } from 'vitest';
import { estimateDocument, estimateText } from '../src/features/library/export/document';

describe('방식별 비교 단계에서 견적 내보내기', () => {
  const snapshot = {
    data: {
      size: '11~20평', a0: '출발 건물', a1: '도착 건물',
      inventory: [{name: '책상', count: 2}],
    },
    price: {
      rangeOnly: true,
      options: [{label: '비교 금액 옵션', low: 40, high: 60, storageExtra: true}],
      distanceBasis: '비용 계산용 거리', missing: ['가격 미확정 항목'],
    },
  };

  it('견적일·저장일을 구분하고 예상 차량을 가격 공개 여부와 독립적으로 보존한다', () => {
    const at = Date.parse('2026-12-12T16:00:00Z');
    const price = {...snapshot.price, quotedOn: '2026-12-11', vehicle: '2.5~5톤'};
    const source = {...snapshot, price, at};
    for (const includePrice of [true, false]) {
      expect(estimateDocument(source, {includePrice}).facts).toEqual([
        {label: '견적일', value: '2026년 12월 11일'},
        {label: '예상 차량', value: '2.5~5톤'},
      ]);
    }
    const saved = estimateDocument({...snapshot, at});
    expect(saved.facts[0]).toEqual({label: '저장일', value: '2026년 12월 13일'});
    expect(estimateDocument(snapshot).facts).toEqual([{label: '예상 차량', value: '미정'}]);
  });
  it('명시적으로 금액을 켜야 방식별 가격과 비용 산정 조건이 나온다', () => {
    const conditions = estimateText(estimateDocument(snapshot));
    expect(conditions).toContain('책상 2개');
    expect(conditions).toContain('출발 건물');
    expect(conditions).not.toMatch(/비교 금액 옵션|비용 계산용 거리|가격 미확정 항목|보관료|만 원/);
    const priced = estimateText(estimateDocument(snapshot, {includePrice: true}));
    for (const label of ['방식별 예상 비용', '비교 금액 옵션', '보관료 별도', '비용 계산용 거리'])
      expect(priced).toContain(label);
  });
  it('품목의 실제 수량과 작업 요청을 분리하고 이전 건물 설비를 운반 답변에 섞지 않는다', () => {
    const doc = estimateDocument({...snapshot, data:{...snapshot.data, lift0:'있어요', use0:'가능해요',
      way1:'계단', f1:'5', inventory:[
        {name:'냉장고', description:'양문형냉장고(4도어)', count:12, install:true},
        {name:'기타', description:'상자 3호 · 60cm · 비고: 유리 재질', count:2},
      ]}});
    expect(doc.cargo).toEqual([
      {name:'양문형냉장고', specification:'4도어', count:12, notes:['설치 요청']},
      {name:'상자 3호', specification:'60cm', count:2, notes:['유리 재질']},
    ]);
    expect(doc.route.stops[0].transport).toMatchObject({label:'운반',value:'미정'});
    expect(doc.route.stops[0].facts?.map(row => row.label)).not.toContain('건물 설비');
    expect(doc.route.stops[1].floor).toBe('5층');
    expect(doc.route.stops[1].transport).toMatchObject({label:'운반',value:'계단 이용'});
  });
  it('상담 후 결정인 장소의 인원은 숨기고 실제 입력한 인원과 메모만 내보낸다', () => {
    const data = {...snapshot.data, type:'일반이사', way0:'상담 후 결정', way1:'계단',
      helpers0:'2명 이상', helpers1:'2명 이상', n0:'후문에서 만나요'};
    const doc = estimateDocument({...snapshot,data});
    expect(doc.route.shared).toBeNull();
    expect(doc.route.stops[0].facts).toEqual([{label:'운반 메모',value:'후문에서 만나요'}]);
    expect(doc.route.stops[1].facts).toContainEqual({label:'함께 들 사람',value:'2명 이상'});
    const undecided = estimateDocument({...snapshot,data:{...data, helpers1:'미정', n0:''}});
    expect(undecided.route.stops[0].detailsLabel).toBe('운반 메모 남기기');
    expect(undecided.route.stops[1].facts).toEqual([]);
    expect(estimateText(undecided)).not.toMatch(/운반 도움|함께 들 사람|메모 남기기/);
  });
  for (const includePrice of [false, true]) {
    it('일반·보관 일정과 미정 상태를 보존한다 (금액 포함 ' + includePrice + ')', () => {
      const rows = (schedule: Record<string, string | boolean>) => Object.fromEntries(
        estimateDocument({...snapshot, data:{...snapshot.data, ...schedule}}, {includePrice})
          .schedule.map(row => [row.label, row.value]),
      );
      expect(rows({date: '2030-02-03', pickupDate: '2030-02-09'})).toMatchObject({'이사 날짜': '2030년 2월 3일'});
      expect(rows({pickupDate: '2030-02-09'})).not.toHaveProperty('짐 받는 날');
      expect(rows({type:'보관이사', date:'2030-02-03', pickupDate:'2030-02-09'}))
        .toMatchObject({'짐 맡기는 날':'2030년 2월 3일', '짐 받는 날':'2030년 2월 9일'});
      expect(rows({type:'보관이사', period:'2월 초', pickupDeferred:true, storagePeriod:'2주'}))
        .toMatchObject({'짐 맡기는 날':'2월 초', '짐 받는 날':'미정', '보관 기간':'예상 기간 · 2주'});
      expect(rows({dateDeferred:true})).toHaveProperty('이사 날짜', '미정');
    });
  }

});
