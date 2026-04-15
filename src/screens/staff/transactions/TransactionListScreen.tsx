import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { transactionApi } from '../../../services/api';
import type { Transaction } from '../../../services/api';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

type Nav = NativeStackNavigationProp<StaffStackParamList>;

type FilterType = 'All' | 'Payment' | 'Purchase';

const FILTER_TABS: FilterType[] = ['All', 'Payment', 'Purchase'];
const PAGE_SIZE = 15;

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getTypeLabel(
  type: string | null | undefined,
  source?: string,
): string {
  const t = type?.toLowerCase();
  if (t === 'in') return 'Income';
  if (t === 'out') return 'Expense';
  if (t === 'transfer-in') return 'Transfer In';
  if (t === 'transfer-out') return 'Transfer Out';
  if (t === 'payment') return 'Payment';
  return source ?? 'Transaction';
}

function getDotColor(type: string | null | undefined): string {
  const t = type?.toLowerCase();
  if (t === 'in' || t === 'payment' || t === 'transfer-in')
    return colors.success;
  if (t === 'out' || t === 'transfer-out') return colors.error;
  if (t === 'transfer') return '#3B82F6';
  return colors.textSecondary;
}

function getAmountColor(type: string | null | undefined): string {
  const t = type?.toLowerCase();
  if (t === 'in' || t === 'payment' || t === 'transfer-in')
    return colors.success;
  if (t === 'out' || t === 'transfer-out') return colors.error;
  return colors.text;
}

function getAmountPrefix(type: string | null | undefined): string {
  const t = type?.toLowerCase();
  if (t === 'in' || t === 'payment' || t === 'transfer-in') return '+';
  if (t === 'out' || t === 'transfer-out') return '-';
  return '';
}

interface StatCardProps {
  label: string;
  value: string;
  accent: string;
}

function StatCard({ label, value, accent }: StatCardProps) {
  return (
    <View style={[statStyles.card, { borderLeftColor: accent }]}>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: spacing.md,
    borderLeftWidth: 3,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  label: { fontSize: 11, color: colors.textSecondary },
});

export function TransactionListScreen() {
  const navigation = useNavigation<Nav>();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const isFirstLoad = useRef(true);
  const isFetchingRef = useRef(false);

  const fetchTransactions = useCallback(
    async (pageNum: number, filter: FilterType, append = false) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      if (pageNum === 1 && !append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const filters =
          filter === 'All' ? undefined : { source: filter.toLowerCase() };
        const res = await transactionApi.listTransactions(
          pageNum,
          PAGE_SIZE,
          filters,
        );

        setTotalPages(res.pages || Math.ceil((res.total || 0) / PAGE_SIZE));

        if (append) {
          setTransactions(prev => [...prev, ...res.results]);
        } else {
          setTransactions(res.results);
        }
        setPage(pageNum);
      } catch {
        Alert.alert('Error', 'Failed to load transactions');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
        isFetchingRef.current = false;
      }
    },
    [],
  );

  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      fetchTransactions(1, selectedFilter);
    }
  }, []);

  useEffect(() => {
    if (isFirstLoad.current) return;
    setPage(1);
    setTransactions([]);
    fetchTransactions(1, selectedFilter);
  }, [selectedFilter]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTransactions(1, selectedFilter);
  };

  const handleLoadMore = () => {
    if (!loadingMore && !loading && page < totalPages) {
      fetchTransactions(page + 1, selectedFilter, true);
    }
  };

  const fmt = (n: number) =>
    `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const income = transactions
    .filter(t =>
      ['in', 'payment', 'transfer-in'].includes(
        (t.transactionType ?? '').toLowerCase(),
      ),
    )
    .reduce((sum, t) => sum + parseFloat((t.amount ?? '0').toString()), 0);

  const expense = transactions
    .filter(t =>
      ['out', 'transfer-out'].includes((t.transactionType ?? '').toLowerCase()),
    )
    .reduce((sum, t) => sum + parseFloat((t.amount ?? '0').toString()), 0);

  const net = income - expense;

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={styles.card}>
      <View
        style={[
          styles.typeIndicator,
          { backgroundColor: getDotColor(item.transactionType) },
        ]}
      />
      <View style={styles.cardInner}>
        <View style={styles.cardTop}>
          <View style={styles.cardLeft}>
            <Text style={styles.cardTitle}>
              {getTypeLabel(item.transactionType, item.source)}
            </Text>
            {item.typeDetail?.name ? (
              <View style={styles.typePill}>
                <Text style={styles.typePillText}>{item.typeDetail.name}</Text>
              </View>
            ) : null}
          </View>
          <Text
            style={[
              styles.amount,
              { color: getAmountColor(item.transactionType) },
            ]}
          >
            {getAmountPrefix(item.transactionType)}
            {fmt(parseFloat((item.amount ?? '0').toString()))}
          </Text>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.cardMeta}>
            <Text style={styles.cardDate}>
              {formatDate(item.transactionDate)}
            </Text>
            {item.balanceAfter ? (
              <Text style={styles.cardBalance}>
                · Bal: {fmt(parseFloat(item.balanceAfter))}
              </Text>
            ) : null}
          </View>
          {item.account ? (
            <View style={styles.accountPill}>
              <Text style={styles.accountPillText}>{item.account.name}</Text>
            </View>
          ) : null}
        </View>

        {item.note ? (
          <Text style={styles.cardNote} numberOfLines={1}>
            📝 {item.note}
          </Text>
        ) : null}
      </View>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>📋</Text>
        <Text style={styles.emptyText}>No transactions found</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.summaryRow}>
        <StatCard label="Net" value={fmt(net)} accent={colors.primary} />
        <View style={styles.summaryGap} />
        <StatCard label="Income" value={fmt(income)} accent={colors.success} />
        <View style={styles.summaryGap} />
        <StatCard label="Expense" value={fmt(expense)} accent={colors.error} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsContainer}
        style={styles.tabsScroll}
      >
        {FILTER_TABS.map(tab => (
          <TouchableOpacity
            activeOpacity={0.9}
            key={tab}
            style={[styles.tab, selectedFilter === tab && styles.tabActive]}
            onPress={() => setSelectedFilter(tab)}
          >
            <Text
              style={[
                styles.tabText,
                selectedFilter === tab && styles.tabTextActive,
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && transactions.length === 0 ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={item => String(item.id)}
          renderItem={renderTransaction}
          contentContainerStyle={styles.listContent}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.2}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.fab}
        onPress={() => setAddModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.modalOverlay}
          onPress={() => setAddModalVisible(false)}
        >
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>New Transaction</Text>

            {[
              { label: 'Expense', emoji: '🔴', type: 'expense' as const },
              { label: 'Income', emoji: '🟢', type: 'income' as const },
              { label: 'Transfer', emoji: '🔵', type: 'transfer' as const },
            ].map(opt => (
              <TouchableOpacity
                activeOpacity={0.9}
                key={opt.type}
                style={styles.sheetOption}
                onPress={() => {
                  setAddModalVisible(false);
                  navigation.navigate('AddTransaction', { type: opt.type });
                }}
              >
                <Text style={styles.sheetOptionEmoji}>{opt.emoji}</Text>
                <Text style={styles.sheetOptionText}>Add {opt.label}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.sheetCancel}
              onPress={() => setAddModalVisible(false)}
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  summaryGap: { width: spacing.sm },

  tabsScroll: { maxHeight: 48 },
  tabsContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.white },

  listContent: { padding: spacing.lg, paddingBottom: 100 },
  loaderContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  cardAccount: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  cardType: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 1,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 14,
    marginBottom: spacing.sm,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  typeIndicator: {
    width: 4,
    borderRadius: 2,
  },
  cardInner: {
    flex: 1,
    padding: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  cardLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  typePill: {
    alignSelf: 'flex-start',
    backgroundColor: `${colors.primary}15`,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  typePillText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  cardBalance: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  accountPill: {
    backgroundColor: `${colors.primary}12`,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  accountPillText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  amount: {
    fontSize: 16,
    fontWeight: '800',
  },
  cardNote: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.md },
  cardBody: { flex: 1 },
  cardSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  cardSource: { fontSize: 11, color: colors.textLight, marginTop: 1 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { fontSize: 14, color: colors.textSecondary },

  footerLoader: { paddingVertical: spacing.lg, alignItems: 'center' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { fontSize: 28, color: colors.white, lineHeight: 32 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.xl,
    paddingBottom: 36,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetOptionEmoji: { fontSize: 20, marginRight: spacing.md },
  sheetOptionText: { fontSize: 15, color: colors.text, fontWeight: '500' },
  sheetCancel: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  sheetCancelText: { fontSize: 15, color: colors.error, fontWeight: '500' },
});
