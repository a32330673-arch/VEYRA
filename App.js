import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar as RNStatusBar,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@mudeer_mahfazati_pro_v1';

const CATEGORIES = [
  { id: 'food', label: 'أكل وقهوة' },
  { id: 'transport', label: 'مواصلات' },
  { id: 'study', label: 'جامعة ودراسة' },
  { id: 'housing', label: 'سكن وفواتير' },
  { id: 'lifestyle', label: 'فسح وخروجات' },
  { id: 'income', label: 'دخل / إيداع' },
];

function getRemainingDaysInMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();
  return Math.max(1, lastDay - currentDay + 1);
}

function formatMoney(amount, hidden) {
  if (hidden) return '••••••';
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ج.م`;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [hideBalances, setHideBalances] = useState(false);

  const [userName, setUserName] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [initialBudgetInput, setInitialBudgetInput] = useState('');

  const [balance, setBalance] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [transactions, setTransactions] = useState([]);

  const [txType, setTxType] = useState('expense'); // 'expense' | 'income'
  const [selectedCategory, setSelectedCategory] = useState('food');
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const persistData = async (nextState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      // يمكن إضافة معالجة لاحقة
    }
  };

  useEffect(() => {
    const initApp = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.userName === 'string') setUserName(parsed.userName);
          if (typeof parsed.balance === 'number') setBalance(parsed.balance);
          if (typeof parsed.totalSpent === 'number') setTotalSpent(parsed.totalSpent);
          if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
        }
      } catch (e) {
        // تجاهل الخطأ عند أول تشغيل
      } finally {
        setLoading(false);
      }
    };
    initApp();
  }, []);

  const handleCompleteOnboarding = async () => {
    const cleanName = nameInput.trim() || 'صديقي';
    const budgetVal = parseFloat(initialBudgetInput);
    const startBalance = !Number.isNaN(budgetVal) && budgetVal >= 0 ? budgetVal : 0;

    const welcomeTx =
      startBalance > 0
        ? [
            {
              id: String(Date.now()),
              type: 'income',
              categoryLabel: 'رصيد افتتاحي',
              note: 'بداية المحفظة',
              amount: startBalance,
              dateLabel: new Date().toLocaleDateString('ar-EG'),
            },
          ]
        : [];

    setUserName(cleanName);
    setBalance(startBalance);
    setTotalSpent(0);
    setTransactions(welcomeTx);

    await persistData({
      userName: cleanName,
      balance: startBalance,
      totalSpent: 0,
      transactions: welcomeTx,
    });
  };

  const handleAddTransaction = async () => {
    const num = parseFloat(amountInput);
    if (Number.isNaN(num) || num <= 0) return;

    const isExpense = txType === 'expense';
    const nextBalance = isExpense ? balance - num : balance + num;
    const nextTotalSpent = isExpense ? totalSpent + num : totalSpent;

    const catObj = CATEGORIES.find((c) => c.id === selectedCategory);
    const newTx = {
      id: String(Date.now()),
      type: txType,
      categoryLabel: catObj ? catObj.label : isExpense ? 'مصروف' : 'دخل',
      note: noteInput.trim() || (isExpense ? 'معاملة مالية' : 'إضافة رصيد'),
      amount: num,
      dateLabel: new Date().toLocaleDateString('ar-EG'),
    };

    const nextTransactions = [newTx, ...transactions].slice(0, 40);

    setBalance(nextBalance);
    setTotalSpent(nextTotalSpent);
    setTransactions(nextTransactions);
    setAmountInput('');
    setNoteInput('');

    await persistData({
      userName,
      balance: nextBalance,
      totalSpent: nextTotalSpent,
      transactions: nextTransactions,
    });
  };

  const safeDailySpend = useMemo(() => {
    if (balance <= 0) return 0;
    const daysLeft = getRemainingDaysInMonth();
    return balance / daysLeft;
  }, [balance]);

  if (loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <View style={styles.centerState}>
          <Text style={styles.brandTag}>MUDEER MAHFZATI</Text>
          <Text style={styles.loadingText}>جاري تجهيز محفظتك الذكية...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!userName) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.onboardingWrap} keyboardShouldPersistTaps="handled">
          <View style={styles.heroCard}>
            <Text style={styles.brandTag}>مدير محفظتي • إصدار احترافي</Text>
            <Text style={styles.heroTitle}>إدارة سيولة ذكية وهادئة</Text>
            <Text style={styles.heroSubtitle}>
              اعرف رصيدك الحقيقي، ومعدلك اليومي الآمن للصرف، وتابع فلوسك بدون تعقيد.
            </Text>

            <Text style={styles.fieldLabel}>اسمك إيه؟</Text>
            <TextInput
              style={styles.input}
              placeholder="اكتب اسمك"
              placeholderTextColor="#64748b"
              value={nameInput}
              onChangeText={setNameInput}
            />

            <Text style={styles.fieldLabel}>ميزانيتك أو رصيدك الحالي (ج.م)</Text>
            <TextInput
              style={styles.input}
              placeholder="مثال: 3500"
              placeholderTextColor="#64748b"
              keyboardType="numeric"
              value={initialBudgetInput}
              onChangeText={setInitialBudgetInput}
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleCompleteOnboarding}>
              <Text style={styles.primaryBtnText}>ابدأ تجربتك الآن</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Top Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.privacyBtn}
            onPress={() => setHideBalances((prev) => !prev)}
          >
            <Text style={styles.privacyBtnText}>
              {hideBalances ? 'إظهار الأرقام' : 'إخفاء الأرقام'}
            </Text>
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.greeting}>أهلاً، {userName}</Text>
            <Text style={styles.subGreeting}>ملخص السيولة والمعدل اليومي</Text>
          </View>
        </View>

        {/* Liquidity Hero Card */}
        <View style={styles.liquidityCard}>
          <Text style={styles.cardCaption}>الرصيد المتاح الفعلي</Text>
          <Text style={styles.mainBalance}>{formatMoney(balance, hideBalances)}</Text>

          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>المصروف حتى الآن</Text>
              <Text style={styles.metricExpense}>{formatMoney(totalSpent, hideBalances)}</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>معدل الصرف اليومي الآمن</Text>
              <Text style={styles.metricSafe}>{formatMoney(safeDailySpend, hideBalances)}</Text>
            </View>
          </View>
        </View>

        {/* Quick Transaction Composer */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>تسجيل حركة سريعة</Text>

          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchBtn, txType === 'income' && styles.switchIncomeActive]}
              onPress={() => setTxType('income')}
            >
              <Text style={styles.switchText}>إضافة دخل (+)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchBtn, txType === 'expense' && styles.switchExpenseActive]}
              onPress={() => setTxType('expense')}
            >
              <Text style={styles.switchText}>تسجيل مصروف (-)</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.categoriesWrap}>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            placeholder="المبلغ بالجنيه (مثال: 65)"
            placeholderTextColor="#64748b"
            keyboardType="numeric"
            value={amountInput}
            onChangeText={setAmountInput}
          />

          <TextInput
            style={styles.input}
            placeholder="تفصيل مختصر (اختياري - مثال: مواصلات أو قهوة)"
            placeholderTextColor="#64748b"
            value={noteInput}
            onChangeText={setNoteInput}
          />

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              txType === 'expense' ? styles.expenseSubmit : styles.incomeSubmit,
            ]}
            onPress={handleAddTransaction}
          >
            <Text style={styles.primaryBtnText}>
              {txType === 'expense' ? 'تأكيد خصم المصروف' : 'تأكيد إضافة الدخل'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Activity */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>آخر الحركات</Text>
          {transactions.length === 0 ? (
            <Text style={styles.emptyText}>لا توجد معاملات مسجلة بعد.</Text>
          ) : (
            transactions.map((item) => {
              const isExp = item.type === 'expense';
              return (
                <View key={item.id} style={styles.txRow}>
                  <Text style={[styles.txAmount, isExp ? styles.txMinus : styles.txPlus]}>
                    {hideBalances
                      ? '••••'
                      : `${isExp ? '-' : '+'}${Number(item.amount).toFixed(2)} ج.م`}
                  </Text>
                  <View style={styles.txInfo}>
                    <Text style={styles.txTitle}>{item.note}</Text>
                    <Text style={styles.txMeta}>
                      {item.categoryLabel} • {item.dateLabel}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#070b14',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 12 : 0,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  brandTag: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
    textAlign: 'right',
  },
  loadingText: {
    color: '#cbd5e1',
    fontSize: 16,
    fontWeight: '600',
  },
  onboardingWrap: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  heroTitle: {
    color: '#f8fafc',
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'right',
  },
  heroSubtitle: {
    color: '#94a3b8',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
    textAlign: 'right',
  },
  fieldLabel: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'right',
  },
  input: {
    backgroundColor: '#070b14',
    color: '#f8fafc',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#283548',
    marginBottom: 12,
    textAlign: 'right',
  },
  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    backgroundColor: '#10b981',
  },
  expenseSubmit: {
    backgroundColor: '#ef4444',
  },
  incomeSubmit: {
    backgroundColor: '#10b981',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  content: {
    padding: 18,
    paddingBottom: 36,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  greeting: {
    color: '#f8fafc',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'right',
  },
  subGreeting: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
    textAlign: 'right',
  },
  privacyBtn: {
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#283548',
  },
  privacyBtnText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '700',
  },
  liquidityCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  cardCaption: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 6,
  },
  mainBalance: {
    color: '#f8fafc',
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'right',
    marginBottom: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#090e1a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 4,
    textAlign: 'right',
  },
  metricExpense: {
    color: '#f87171',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
  },
  metricSafe: {
    color: '#34d399',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
  },
  sectionCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'right',
  },
  switchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#283548',
    alignItems: 'center',
  },
  switchExpenseActive: {
    backgroundColor: '#451a1a',
    borderColor: '#ef4444',
  },
  switchIncomeActive: {
    backgroundColor: '#064e3b',
    borderColor: '#10b981',
  },
  switchText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
  categoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#283548',
  },
  chipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  chipText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#052e16',
    fontWeight: '700',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 12,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  txInfo: {
    flex: 1,
    marginLeft: 12,
  },
  txTitle: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  txMeta: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'right',
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  txMinus: {
    color: '#f87171',
  },
  txPlus: {
    color: '#34d399',
  },
});
