import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const PRICE = 'Price is in rupees to two decimal places.';
const WALTER = 'Walter’s model: the firm uses only retained earnings, and r and Ke stay constant.';

export const { pack, templates } = defineGuide('F08', {
  summary: 'Decide how much profit a company should pay out and estimate what that choice does to the share price.',
  under: 'Ignore tax and issue costs unless the question says otherwise.',
  concepts: [
    { id: 'c1', title: 'Forms of dividend', oneLiner: 'Cash and buyback pay money out; bonus shares and splits only cut the same ownership into more shares.', links: ['c2'] },
    { id: 'c2', title: 'What governs the dividend decision', oneLiner: 'Funds needed, returns available, cash, control, shareholders’ wishes and legal limits decide the payout.', links: ['c3', 'c7'] },
    { id: 'c3', title: 'Retention and growth', oneLiner: 'Growth g = b × r: the retention ratio times the return on the money retained.', links: ['c6', 'c8'] },
    { id: 'c4', title: 'Modigliani and Miller', oneLiner: 'In a perfect market the dividend does not change the value of the firm; earning power does.', links: ['c5'] },
    { id: 'c5', title: 'Walter’s model', oneLiner: 'P = [D + (r ÷ Ke)(E − D)] ÷ Ke: retain all if r > Ke, pay all if r < Ke.', links: ['c6', 'c4'] },
    { id: 'c6', title: 'Gordon’s model', oneLiner: 'P0 = E1(1 − b) ÷ (Ke − br), and investors prefer a dividend now to a doubtful gain later.', links: ['c3', 'c8'] },
    { id: 'c7', title: 'Graham and Dodd, and Lintner', oneLiner: 'Graham and Dodd weight dividends heavily; Lintner moves the dividend part of the way to a target payout each year.', links: ['c2'] },
    { id: 'c8', title: 'Dividend discount models', oneLiner: 'A share is worth the present value of its future dividends, with no, constant or changing growth.', links: ['c3', 'c6'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'A family shop makes a profit. The family can take it home to spend, or put it back to buy more stock. Taking it home feels safe; putting it back pays only if the new stock earns well.\n\nA company has the same choice. The part of **profit after tax** given to shareholders is the **dividend**; the rest is **retained earnings**. The share is **ex-dividend** when a buyer no longer gets the declared dividend.\n\nRetained money is equity without issue costs, and it does not dilute control.',
    },
    {
      type: 'table',
      table: {
        caption: 'Forms of payout',
        head: ['Form', 'Cash leaves?', 'Effect'],
        rows: [
          ['Cash dividend', 'Yes', 'Price falls ex-dividend by about the dividend'],
          ['Share buyback', 'Yes', 'Bought shares are cancelled; fewer shares remain'],
          ['Bonus shares', 'No', 'Reserves become share capital; net worth unchanged'],
          ['Stock split', 'No', 'Face value falls, number of shares rises; reserves unchanged'],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Which payout gives the highest price (Walter and Gordon)',
        head: ['Firm', 'Test', 'Best payout'],
        rows: [
          ['Growth', 'r > Ke', 'Nil'],
          ['Constant', 'r = Ke', 'Any: price does not change'],
          ['Declining', 'r < Ke', '100%'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Two models on one company',
      md: 'EPS is ₹ 12, r = 24% and Ke = 16%. The company pays ₹ 9 and keeps ₹ 3.\n\n**Walter**: P = [9 + (24 ÷ 16) × 3] ÷ 0.16 = 13.50 ÷ 0.16 = **₹ 84.38**.\n\n**Gordon**, retaining 25%: g = 0.25 × 24% = 6%. P = 9 ÷ (0.16 − 0.06) = **₹ 90**.\n\nThe firm earns more than shareholders require, so under both models a lower payout would lift the price.',
    },
    {
      type: 'steps',
      title: 'MM: proving that the dividend does not matter',
      steps: [
        { title: 'Year-end price', md: 'P1 = P0 × (1 + Ke) − D1.' },
        { title: 'Money to raise', md: 'Investment − (earnings − total dividend).' },
        { title: 'New shares', md: 'Money to raise ÷ P1.' },
        { title: 'Value today', md: '[(n + new shares) × P1 − investment + earnings] ÷ (1 + Ke). Work it with and without dividend: the two agree.' },
      ],
    },
    { type: 'why', md: 'MM shows that in a perfect world value comes from what the business earns. So a real dividend policy matters only because the world has taxes, costs, uncertainty and investors who want income.' },
  ],
  cards: [
    ['c1', 'How does a bonus issue affect net worth?', 'Not at all: reserves fall and share capital rises by the same amount.', 'Retained earnings become new shares given free to holders.', 'Saying that shareholders become richer.'],
    ['c1', 'Conditions for a bonus issue?', 'Articles allow it; partly paid shares made fully paid; no default on loans, interest or statutory dues; not instead of dividend; not from revaluation reserve.', 'Free reserves and securities premium can be used.', 'Using a reserve created by revaluing land.'],
    ['c1', 'Stock split versus bonus issue?', 'A split lowers the face value of each share; a bonus keeps face value and capitalises reserves.', 'One ₹ 10 share becomes five ₹ 2 shares.', 'Saying that a split moves reserves into capital.'],
    ['c1', 'Why does a company buy back shares?', 'To return surplus cash; the bought shares are cancelled, leaving fewer shares to share later dividends.', 'By open market purchase or a tender offer at a fixed price.', 'Treating buyback as raising funds.'],
    ['c2', 'Out of what may a dividend be declared under the Companies Act, 2013?', 'Current or past undistributed profits after depreciation, or money given by a government under a guarantee.', 'Unrealised and revaluation gains are left out.', 'Paying it out of a revaluation gain.'],
    ['c2', 'Fixed dividend per share versus fixed payout ratio?', 'The first keeps the rupee amount steady; the second keeps the percentage of earnings steady, so the amount moves with profit.', 'At 30% payout, EPS of ₹ 20 gives ₹ 6 and EPS of ₹ 14 gives ₹ 4.20.', 'Saying both give a steady rupee amount.'],
    ['c2', 'Growth company versus mature company payout?', 'Growth companies retain much to fund projects; mature companies with few projects pay out more.', 'A new battery maker pays little; an old utility pays a lot.', 'Thinking a low payout shows weak profits.'],
    ['c3', 'Formula for growth from retention?', 'g = b × r, where b is the retention ratio.', 'Retain 30% and earn 20%: growth is 6%.', 'Using the payout ratio in place of b.'],
    ['c4', 'MM price formula?', 'P0 = (P1 + D1) ÷ (1 + Ke).', 'P0 ₹ 80, Ke 15%, D1 ₹ 4: P1 is ₹ 88.', 'Forgetting that P1 falls when the dividend is paid.'],
    ['c4', 'Assumptions of MM?', 'Perfect markets, rational investors, no tax differences, a fixed investment policy, no issue or transaction costs, no uncertainty.', 'Home-made dividend: sell a few shares to get cash.', 'Claiming the result holds with taxes and issue costs.'],
    ['c5', 'Walter’s formula?', 'P = [D + (r ÷ Ke)(E − D)] ÷ Ke.', 'E ₹ 15, D ₹ 5, r 24%, Ke 20%: [5 + 1.2 × 10] ÷ 0.20 = ₹ 85.', 'Dropping the final division by Ke.'],
    ['c6', 'Gordon’s formula on earnings?', 'P0 = E1(1 − b) ÷ (Ke − br), valid only when Ke > br.', 'E1 ₹ 8, payout 75%, Ke 15%, r 20%: 6 ÷ 0.10 = ₹ 60.', 'Using it when growth is not below Ke.'],
    ['c6', 'What is the bird-in-hand argument?', 'Investors fear risk and value a dividend now above a later gain, so they discount retaining firms more heavily.', 'Gordon’s revised view: the discount rate rises with retention.', 'Attributing it to MM.'],
    ['c7', 'Graham and Dodd’s formula?', 'P = m(D + E ÷ 3), where m is a multiplier.', 'm 8, D ₹ 6, E ₹ 12: ₹ 80.', 'Dividing D by 3 instead of E.'],
    ['c7', 'Lintner’s formula?', 'D1 = D0 + [(EPS × target payout) − D0] × adjustment factor.', 'D0 ₹ 2, EPS ₹ 10, target 40%, factor 0.5: ₹ 3.', 'Jumping straight to the target dividend.'],
    ['c8', 'Value of a no-growth share?', 'P0 = D ÷ Ke.', '₹ 9 dividend at 12% gives ₹ 75.', 'Multiplying by (1 + g) with g of nil.'],
    ['c8', 'Constant growth value of a share?', 'P0 = D0(1 + g) ÷ (Ke − g); the price and dividend then both grow at g.', 'D0 ₹ 5, g 4%, Ke 12%: 5.20 ÷ 0.08 = ₹ 65.', 'Using the last dividend without growing it.'],
    ['c8', 'How is changing growth valued?', 'Discount each dividend of the uneven years, then add the discounted value of the share at the point where growth settles.', 'High growth for 3 years, then steady growth.', 'Forgetting to discount the later value back.'],
  ],
  questions: [
    mcq({
      c: 'c1', d: 'easy',
      ask: 'Which of these raises the number of shares but leaves both total share capital and reserves unchanged?',
      right: 'A stock split',
      wrong: [
        ['A bonus issue', 'Bonus confused with split', 'A bonus issue capitalises reserves.'],
        ['A cash dividend', 'Cash payout chosen', 'A dividend leaves the number of shares unchanged.'],
        ['A rights issue', 'Fresh issue chosen', 'A rights issue brings in new money and adds to share capital.'],
      ],
      hint: 'Only the face value changes.',
      work: [['Split', 'One share of higher face value becomes several of lower face value']],
      why: 'A split divides shares; net worth and reserves stay as they are.',
    }),
    tf({
      c: 'c4', d: 'easy',
      ask: 'Under the Modigliani and Miller approach, a company that pays a bigger dividend has a higher total value.',
      right: false,
      reason: 'The extra dividend is exactly offset by a lower year-end price and more new shares.',
      slip: ['Dividend read as extra wealth', 'Cash received comes with an equal fall in the value of the shares held.'],
      hint: 'What happens to P1?',
      work: [['Price', 'P1 = P0(1 + Ke) − D1'], ['Value', 'Unchanged in all cases']],
      why: 'Value depends on earning power and investment, not on the split of earnings.',
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { eps: range(8, 30, 2), dps: range(2, 12, 1), r: [12, 15, 16, 18, 20] },
      when: (v) => v.dps < v.eps * 0.8 && v.dps > v.eps * 0.2,
      ask: (v) => `A company has EPS of ${inr(v.eps)}, pays a dividend of ${inr(v.dps)} a share and earns ${v.r}% on retained funds. Find the growth rate.`,
      unit: 'percent',
      answer: (v) => ((v.eps - v.dps) / v.eps) * v.r,
      check: (v) => v.r - (v.dps * v.r) / v.eps,
      wrong: [
        [(v) => (v.dps / v.eps) * v.r, 'Payout ratio used', 'Growth comes from what is kept, not from what is paid.'],
        [(v) => v.r, 'All earnings assumed retained', 'Only the retained share is reinvested.'],
        [(v) => ((v.eps - v.dps) / v.eps) * 100, 'Retention ratio given as growth', 'Retention must be multiplied by the return.'],
      ],
      hint: 'b = (EPS − DPS) ÷ EPS.',
      work: (v) => [['Retention ratio', `(${inr(v.eps)} − ${inr(v.dps)}) ÷ ${inr(v.eps)}`], ['Growth', `b × ${v.r}%`]],
      why: 'Growth = retention ratio × return.',
      note: 'Percentage to two decimal places.',
    }),
    calc({
      c: 'c8', d: 'easy',
      vars: { d0: range(3, 12, 1), g: [4, 5, 6, 8], ke: [12, 14, 15, 16] },
      ask: (v) => `A share has just paid a dividend of ${inr(v.d0)}. Dividends will grow at ${v.g}% a year for ever and the cost of equity is ${v.ke}%. Find the price.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => (v.d0 * (1 + v.g / 100)) / ((v.ke - v.g) / 100),
      check: (v) => (v.d0 * (100 + v.g)) / (v.ke - v.g),
      wrong: [
        [(v) => v.d0 / ((v.ke - v.g) / 100), 'Next dividend not grown', 'The price uses the dividend one year ahead.'],
        [(v) => v.d0 / (v.ke / 100), 'Growth ignored', 'This is the no-growth value.'],
        [(v) => (v.d0 * (1 + v.g / 100)) / (v.ke / 100), 'Growth not taken off the rate', 'The divisor is Ke − g.'],
      ],
      hint: 'Grow the dividend once, then divide by Ke − g.',
      work: (v) => [['D1', `${inr(v.d0)} × ${1 + v.g / 100}`], ['Price', `D1 ÷ (${v.ke}% − ${v.g}%)`]],
      why: 'With constant growth, P0 = D1 ÷ (Ke − g).',
      note: PRICE,
    }),
    mcq({
      c: 'c5', d: 'easy',
      ask: 'On Walter’s model, a company whose return on investment is below its cost of equity gets the highest share price by paying out',
      right: 'all of its earnings',
      wrong: [
        ['none of its earnings', 'Growth firm rule applied', 'Retaining suits only returns above Ke.'],
        ['half of its earnings', 'Middle course assumed', 'Price rises steadily with payout here.'],
        ['its depreciation only', 'Depreciation treated as profit', 'Payout is a share of earnings.'],
      ],
      hint: 'Can the company use the money better than the shareholder?',
      work: [['r < Ke', 'Each retained rupee loses value']],
      why: 'A declining firm should pay 100%.',
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { eps: range(10, 40, 5), payout: [20, 25, 40, 50, 60, 75], r: [9, 14, 15, 18, 20], ke: [10, 12, 15, 16] },
      when: (v) => v.r !== v.ke,
      ask: (v) => `EPS is ${inr(v.eps)}, the payout ratio is ${v.payout}%, the return on investment is ${v.r}% and the cost of equity is ${v.ke}%. Find the share price on Walter’s model.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => ((v.eps * v.payout) / 100 + (v.r / v.ke) * (v.eps - (v.eps * v.payout) / 100)) / (v.ke / 100),
      check: (v) => {
        const d = (v.eps * v.payout) / 100;
        return d / (v.ke / 100) + ((v.r / 100) * (v.eps - d)) / (v.ke / 100) ** 2;
      },
      wrong: [
        [(v) => ((v.eps * v.payout) / 100 + (v.ke / v.r) * (v.eps - (v.eps * v.payout) / 100)) / (v.ke / 100), 'r and Ke turned round', 'The retained part is scaled by r ÷ Ke.'],
        [(v) => v.eps / (v.ke / 100), 'Payout ignored', 'That holds only when r equals Ke.'],
        [(v) => ((v.eps * v.payout) / 100) / (v.ke / 100), 'Retained earnings left out', 'Retained earnings also add value.'],
        [(v) => ((v.eps * v.payout) / 100 + (v.eps - (v.eps * v.payout) / 100) * (v.r / 100)) / (v.ke / 100), 'r used alone', 'The factor is r ÷ Ke.'],
      ],
      hint: 'Find D first.',
      work: (v) => [['Dividend', `${inr(v.eps)} × ${v.payout}%`], ['Price', `[D + (${v.r} ÷ ${v.ke}) × (E − D)] ÷ ${v.ke / 100}`]],
      why: 'Walter adds the dividend to the retained earnings scaled by r ÷ Ke, then capitalises at Ke.',
      note: [PRICE, WALTER],
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { eps: range(10, 40, 5), b: [20, 30, 40, 50, 60], r: [12, 14, 15, 16, 18], ke: [14, 15, 16, 18] },
      when: (v) => (v.b * v.r) / 100 < v.ke - 3 && v.r !== v.ke,
      ask: (v) => `Expected EPS next year is ${inr(v.eps)}. The company retains ${v.b}% and earns ${v.r}% on it. The cost of equity is ${v.ke}%. Find the price on Gordon’s model.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => (v.eps * (1 - v.b / 100)) / (v.ke / 100 - (v.b / 100) * (v.r / 100)),
      check: (v) => (v.eps * (100 - v.b) * 100) / (v.ke * 100 - v.b * v.r),
      wrong: [
        [(v) => v.eps / (v.ke / 100 - (v.b / 100) * (v.r / 100)), 'All earnings treated as dividend', 'Only 1 − b is paid out.'],
        [(v) => (v.eps * (1 - v.b / 100)) / (v.ke / 100), 'Growth ignored', 'Retention gives growth of b × r.'],
        [(v) => (v.eps * (v.b / 100)) / (v.ke / 100 - (v.b / 100) * (v.r / 100)), 'Retention used as payout', 'The numerator is the dividend.'],
      ],
      hint: 'g = b × r.',
      work: (v) => [['Growth', `${v.b}% × ${v.r}% = ${(v.b * v.r) / 100}%`], ['Dividend', `${inr(v.eps)} × ${100 - v.b}%`], ['Price', 'Dividend ÷ (Ke − g)']],
      why: 'Gordon discounts a dividend that grows at b × r.',
      note: PRICE,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { p0: range(90, 250, 20), ke: [10, 12, 15], div: range(4, 16, 2), n: range(10000, 50000, 5000), e: range(200000, 600000, 50000), inv: range(800000, 1600000, 100000) },
      when: (v) => v.inv > v.e && v.n * v.div <= v.e,
      ask: (v) => `A company has ${v.n.toLocaleString('en-IN')} shares at ${inr(v.p0)} and a cost of equity of ${v.ke}%. It will pay ${inr(v.div)} a share at year end, earn ${inr(v.e)} and invest ${inr(v.inv)}. On the MM approach, how many new shares must be issued? Round to the nearest share.`,
      unit: 'count',
      dp: 0,
      answer: (v) => (v.inv - (v.e - v.n * v.div)) / (v.p0 * (1 + v.ke / 100) - v.div),
      check: (v) => ((v.inv - v.e + v.n * v.div) * 100) / (v.p0 * (100 + v.ke) - 100 * v.div),
      wrong: [
        [(v) => (v.inv - v.e) / (v.p0 * (1 + v.ke / 100) - v.div), 'Dividend left out of the funds needed', 'Cash paid as dividend must be replaced.'],
        [(v) => (v.inv - (v.e - v.n * v.div)) / v.p0, 'Old price used', 'New shares are issued at the year-end price.'],
        [(v) => (v.inv - (v.e - v.n * v.div)) / (v.p0 * (1 + v.ke / 100)), 'Year-end price not reduced by dividend', 'P1 = P0(1 + Ke) − D1.'],
        [(v) => v.inv / (v.p0 * (1 + v.ke / 100) - v.div), 'Earnings not used', 'Retained earnings meet part of the investment.'],
      ],
      hint: 'Find P1, then the money that has to be raised.',
      work: (v) => [
        ['P1', `${inr(v.p0)} × ${1 + v.ke / 100} − ${inr(v.div)}`],
        ['Money needed', `${inr(v.inv)} − (${inr(v.e)} − ${inr(v.n * v.div)}) = ${inr(v.inv - v.e + v.n * v.div)}`],
        ['New shares', 'Money needed ÷ P1'],
      ],
      why: 'Whatever is paid out must be raised again, at the ex-dividend price.',
      note: 'Round the number of shares to the nearest whole share.',
    }),
    calc({
      c: 'c7', d: 'medium',
      vars: { d0: range(2, 8, 1), eps: range(15, 40, 5), target: [40, 50, 60], af: [0.3, 0.4, 0.5, 0.6] },
      when: (v) => (v.eps * v.target) / 100 > v.d0 + 1,
      ask: (v) => `Last year’s dividend was ${inr(v.d0)} a share. This year’s EPS is ${inr(v.eps)}, the target payout is ${v.target}% and the adjustment factor is ${v.af}. Find this year’s dividend on Lintner’s model.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => v.d0 + ((v.eps * v.target) / 100 - v.d0) * v.af,
      check: (v) => v.af * ((v.eps * v.target) / 100) + (1 - v.af) * v.d0,
      wrong: [
        [(v) => (v.eps * v.target) / 100, 'Full target paid at once', 'Only part of the gap is closed each year.'],
        [(v) => ((v.eps * v.target) / 100 - v.d0) * v.af, 'Only the change given', 'Add the change to last year’s dividend.'],
        [(v) => v.d0 + (v.eps * v.target * v.af) / 100, 'Old dividend not deducted', 'The factor applies to the gap.'],
      ],
      hint: 'Gap between target dividend and last dividend.',
      work: (v) => [['Target dividend', `${inr(v.eps)} × ${v.target}%`], ['Change', `(target − ${inr(v.d0)}) × ${v.af}`], ['Dividend', 'Last dividend + change']],
      why: 'Managers move dividends gradually towards the target.',
      note: PRICE,
    }),
    calc({
      c: 'c7', d: 'easy',
      vars: { m: [6, 7, 8, 9, 10], dps: range(3, 15, 1), eps: range(12, 36, 3) },
      when: (v) => v.dps < v.eps,
      ask: (v) => `The multiplier is ${v.m}, the dividend per share is ${inr(v.dps)} and EPS is ${inr(v.eps)}. Find the market price on the Graham and Dodd approach.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => v.m * (v.dps + v.eps / 3),
      check: (v) => (v.m * (3 * v.dps + v.eps)) / 3,
      wrong: [
        [(v) => v.m * (v.eps + v.dps / 3), 'D and E exchanged', 'The dividend counts in full; earnings are divided by 3.'],
        [(v) => v.m * (v.dps + v.eps) / 3, 'Both divided by 3', 'Only earnings are divided by 3.'],
        [(v) => v.m * v.eps, 'Multiplier applied to EPS alone', 'The dividend has its own weight.'],
      ],
      hint: 'P = m(D + E ÷ 3).',
      work: (v) => [['Inside the bracket', `${inr(v.dps)} + ${inr(v.eps)} ÷ 3`], ['Price', `× ${v.m}`]],
      why: 'This approach gives dividends a much larger weight than retained earnings.',
      note: PRICE,
    }),
    calc({
      c: 'c8', d: 'complex',
      vars: { d0: range(2, 10, 1), g1: [15, 20, 25], g2: [5, 6, 8], ke: [14, 15, 16] },
      ask: (v) => `A share has just paid ${inr(v.d0)}. The dividend will grow at ${v.g1}% for 2 years and at ${v.g2}% after that. The cost of equity is ${v.ke}%. Find the price today.`,
      unit: 'rupees',
      dp: 2,
      answer: (v) => {
        const d1 = v.d0 * (1 + v.g1 / 100);
        const d2 = d1 * (1 + v.g1 / 100);
        const k = 1 + v.ke / 100;
        const p2 = (d2 * (1 + v.g2 / 100)) / ((v.ke - v.g2) / 100);
        return d1 / k + (d2 + p2) / (k * k);
      },
      check: (v) => {
        const k = 1 + v.ke / 100;
        const d1 = v.d0 * (1 + v.g1 / 100);
        const d2 = d1 * (1 + v.g1 / 100);
        const p1 = d2 / ((v.ke - v.g2) / 100);
        return (d1 + p1) / k;
      },
      wrong: [
        [(v) => (v.d0 * (1 + v.g1 / 100)) / (1 + v.ke / 100) + (v.d0 * (1 + v.g1 / 100) ** 2) / (1 + v.ke / 100) ** 2, 'Later dividends left out', 'The share still pays dividends after year 2.'],
        [(v) => (v.d0 * (1 + v.g2 / 100)) / ((v.ke - v.g2) / 100), 'High growth ignored', 'The first two years grow faster.'],
        [(v) => {
          const d2 = v.d0 * (1 + v.g1 / 100) ** 2;
          return (v.d0 * (1 + v.g1 / 100)) / (1 + v.ke / 100) + d2 / (1 + v.ke / 100) ** 2 + (d2 * (1 + v.g2 / 100)) / ((v.ke - v.g2) / 100);
        }, 'Later value not discounted', 'The value found at the end of year 2 must be brought back two years.'],
      ],
      hint: ['Find D1, D2 and D3.', 'Value the steady part at the end of year 2.'],
      work: (v) => [
        ['Dividends', `D1 = ${inr(v.d0)} × ${1 + v.g1 / 100}; D2 = D1 × ${1 + v.g1 / 100}`],
        ['Price at end of year 2', `D2 × ${1 + v.g2 / 100} ÷ (${v.ke}% − ${v.g2}%)`],
        ['Today', 'Discount D1, D2 and that price'],
      ],
      why: 'Split the future into the uneven years and the steady years.',
      note: PRICE,
    }),
    calc({
      c: 'c5', d: 'complex',
      vars: { eps: [8, 10, 12, 16, 20], r: [18, 20, 24], ke: [15, 16], pay: [25, 40, 50, 60, 75] },
      when: (v) => v.r > v.ke,
      ask: (v) => {
        const d = (v.eps * v.pay) / 100;
        const price = ((d + (v.r / v.ke) * (v.eps - d)) / (v.ke / 100)).toFixed(2);
        return `EPS is ${inr(v.eps)}, r is ${v.r}% and Ke is ${v.ke}%. On Walter’s model the share sells at about ₹ ${price}. Find the payout ratio.`;
      },
      unit: 'percent',
      dp: 0,
      answer: (v) => v.pay,
      check: (v) => {
        const d = (v.eps * v.pay) / 100;
        const price = (d + (v.r / v.ke) * (v.eps - d)) / (v.ke / 100);
        const solved = ((v.r / v.ke) * v.eps - price * (v.ke / 100)) / (v.r / v.ke - 1);
        return (solved / v.eps) * 100;
      },
      wrong: [
        [(v) => 100 - v.pay, 'Retention ratio given', 'The question asks for the share paid out.'],
        [(v) => {
          const price = ((v.eps * v.pay) / 100 + (v.r / v.ke) * (v.eps - (v.eps * v.pay) / 100)) / (v.ke / 100);
          return (1 - (price * (v.ke / 100)) / ((v.r / v.ke) * v.eps)) * 100;
        }, 'D collected wrongly', 'The D terms combine to (r ÷ Ke − 1)D, not (r ÷ Ke)D.'],
        [(v) => {
          const price = ((v.eps * v.pay) / 100 + (v.r / v.ke) * (v.eps - (v.eps * v.pay) / 100)) / (v.ke / 100);
          return ((price * (v.ke / 100)) / v.eps) * 100;
        }, 'Price × Ke taken as the dividend', 'That forgets the value added by retained earnings.'],
        [(v) => (v.eps * v.pay) / 100, 'Dividend per share given as the ratio', 'Divide the dividend by EPS.'],
      ],
      hint: 'Multiply the price by Ke, then solve for D.',
      work: (v) => [['Set up', `Price × ${v.ke / 100} = D + (${v.r} ÷ ${v.ke}) × (${inr(v.eps)} − D)`], ['Then', 'Solve for D and divide by EPS']],
      why: 'Walter’s formula can be run backwards to find the dividend that gives a target price.',
      note: ['Payout ratio in whole percent.', WALTER],
    }),
    caseSet({
      c: 'c5', d: 'medium',
      facts: 'Kosi Cables Ltd. has EPS of ₹ 12 and pays 50% of it. It earns 18% on retained funds and its cost of equity is 15%. The finance head asks what the share is worth on Walter’s model and what payout would be best.',
      parts: [
        {
          ask: 'The present share price on this model is',
          right: '₹ 88.00',
          wrong: [
            ['₹ 80.00', 'Full payout assumed', '12 ÷ 0.15 ignores the retention.'],
            ['₹ 73.33', 'r and Ke turned round', 'Scale by 18 ÷ 15, not 15 ÷ 18.'],
            ['₹ 40.00', 'Dividend only capitalised', '6 ÷ 0.15 leaves out retained earnings.'],
          ],
          why: '(6 + 1.2 × 6) ÷ 0.15 = 88.',
        },
        {
          ask: 'The payout that gives the highest price is',
          right: 'nil',
          wrong: [
            ['50%', 'Current policy assumed best', 'Price rises as payout falls.'],
            ['100%', 'Declining firm rule', 'r exceeds Ke here.'],
            ['any level', 'Constant firm rule', 'That needs r equal to Ke.'],
          ],
          why: 'r = 18% is above Ke = 15%.',
        },
        {
          ask: 'The price at that payout is',
          right: '₹ 96.00',
          wrong: [
            ['₹ 80.00', 'Price at 100% payout', 'Nil payout means D = 0.'],
            ['₹ 66.67', 'r and Ke turned round', 'Use 1.2 × 12 ÷ 0.15.'],
            ['₹ 14.40', 'Division by Ke missed', '1.2 × 12 is only the top line.'],
          ],
          why: '(0 + 1.2 × 12) ÷ 0.15 = 96.',
        },
      ],
      hint: 'Compare r with Ke first.',
      work: [['D', '₹ 6'], ['r ÷ Ke', '1.2']],
      why: 'A growth firm gains by keeping its earnings.',
      note: WALTER,
    }),
    caseSet({
      c: 'c4', d: 'complex',
      facts: 'Pennar Ltd. has 20,000 shares priced at ₹ 200. Its cost of equity is 12%. It expects to earn ₹ 5,00,000 and to invest ₹ 8,50,000 this year. The board may declare ₹ 14 a share at year end or nothing. Apply the MM approach.',
      parts: [
        {
          ask: 'The year-end price if the dividend is paid is',
          right: '₹ 210',
          wrong: [
            ['₹ 224', 'Dividend not deducted', 'That is the price with no dividend.'],
            ['₹ 238', 'Dividend added', 'Paying cash lowers the price.'],
            ['₹ 186', 'Return of 12% not added', 'Start from 200 × 1.12.'],
          ],
          why: '200 × 1.12 − 14 = 210.',
        },
        {
          ask: 'With the dividend, the number of new shares is',
          right: '3,000',
          wrong: [
            ['1,667', 'Dividend cash ignored', '3,50,000 ÷ 210 forgets the ₹ 2,80,000 paid out.'],
            ['3,150', 'Old price used', '6,30,000 ÷ 200.'],
            ['4,048', 'Earnings ignored', '8,50,000 ÷ 210.'],
          ],
          why: 'Raise 8,50,000 − (5,00,000 − 2,80,000) = 6,30,000, at ₹ 210 each.',
        },
        {
          ask: 'The value of the firm today is',
          right: '₹ 40,00,000 either way',
          wrong: [
            ['₹ 40,00,000 only if paid', 'Irrelevance missed', 'The same figure results with no dividend.'],
            ['₹ 44,80,000 with no dividend', 'Value not discounted', 'Divide by 1.12.'],
            ['₹ 48,30,000 when it is paid', 'Year-end value of shares taken', 'Take off investment, add earnings and discount.'],
          ],
          why: '(23,000 × 210 − 8,50,000 + 5,00,000) ÷ 1.12 = 40,00,000.',
        },
      ],
      hint: 'P1, funds to raise, new shares, value.',
      work: [['With dividend', 'P1 210; new shares 3,000'], ['Without', 'P1 224; funds 3,50,000'], ['Value', '20,000 × 200 = 40,00,000']],
      why: 'The dividend is exactly offset by the cost of replacing the cash.',
    }),
    long({
      c: 'c6', d: 'complex',
      ask: 'Tapti Ltd. has earnings for equity of ₹ 36,00,000 and 4,00,000 shares. It earns 20% on retained funds and its cost of equity is 15%. Find EPS and the price on Gordon’s model at payout ratios of 50% and 75%, using EPS as next year’s earnings. State what the result shows.',
      steps: [
        ['EPS = 36,00,000 ÷ 4,00,000 = ₹ 9', 1],
        ['At 50% payout: b = 0.5, g = 10%, dividend ₹ 4.50', 1],
        ['Price = 4.50 ÷ (0.15 − 0.10) = ₹ 90', 1],
        ['At 75% payout: b = 0.25, g = 5%, dividend ₹ 6.75', 1],
        ['Price = 6.75 ÷ (0.15 − 0.05) = ₹ 67.50', 1],
        ['r exceeds Ke, so lower payout raises the price: a growth firm should retain', 1],
      ],
      hint: 'g changes with each payout.',
      work: [['50%', '4.50 ÷ 0.05 = 90'], ['75%', '6.75 ÷ 0.10 = 67.50']],
      why: 'Retained money earning above Ke adds to the price.',
      note: 'Price in rupees.',
    }),
    long({
      c: 'c2', d: 'medium',
      ask: 'A profitable company with large expansion plans and little spare cash must decide on its dividend. Explain the factors its board should weigh.',
      steps: [
        ['Investment opportunities and whether their return beats the cost of equity', 1],
        ['Liquidity: profit is not cash, and a dividend needs cash', 1],
        ['Cost and availability of other finance, including issue costs and the debt-equity mix', 1],
        ['Control: a new issue may dilute the holding of present owners', 1],
        ['Shareholders’ expectations and industry practice, including effect on the share price', 1],
        ['Legal limits under the Companies Act, 2013 on the profits available', 1],
        ['Possible answer: lower payout, perhaps with bonus shares to satisfy holders', 1],
      ],
      hint: 'Think of money, control, people and law.',
      work: [['Plan', 'Name each factor and apply it to this company.']],
      why: 'A good answer applies each factor to the facts.',
    }),
  ],
  glossary: [
    ['Dividend', 'The part of profit after tax paid to shareholders.'],
    ['Retention ratio', 'The share of earnings kept in the business.'],
    ['Payout ratio', 'Dividend per share divided by earnings per share.'],
    ['Ex-dividend', 'Trading without the right to the declared dividend.'],
    ['Bonus shares', 'Free shares made out of reserves.'],
    ['Stock split', 'Dividing each share into several of smaller face value.'],
    ['Buyback', 'A company purchasing its own shares.'],
    ['Home-made dividend', 'Cash a shareholder gets by selling some shares.'],
  ],
});
