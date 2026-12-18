import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addVisit, loadVisits, saveVisits, syncPending } from "./src/storage";

const isToday = (value) =>
  new Date(value).toDateString() === new Date().toDateString();
const formatTime = (value) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
const fakeEndpoint = async (online) => {
  await new Promise((resolve) => setTimeout(resolve, 250));
  if (!online) throw new Error("No connection");
};

export default function App() {
  const [visits, setVisits] = useState([]),
    [screen, setScreen] = useState("today"),
    [online, setOnline] = useState(true),
    [refreshing, setRefreshing] = useState(false),
    [ready, setReady] = useState(false);
  useEffect(() => {
    loadVisits(AsyncStorage).then((value) => {
      setVisits(value);
      setReady(true);
    });
  }, []);
  const sync = async (items = visits) =>
    setVisits(
      await syncPending(items, () => fakeEndpoint(online), AsyncStorage),
    );
  const refresh = async () => {
    setRefreshing(true);
    await sync();
    setRefreshing(false);
  };
  const save = async (data) => {
    const next = [addVisit(data), ...visits];
    await saveVisits(next, AsyncStorage);
    setVisits(next);
    setScreen("today");
    await sync(next);
  };
  if (!ready)
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#173b36" />
      </View>
    );
  const today = visits
    .filter((visit) => isToday(visit.createdAt))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.shell}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>FIELD NOTES</Text>
            <Text style={styles.title}>
              {screen === "today" ? "Today’s visits" : "Log a visit"}
            </Text>
          </View>
          <Pressable onPress={() => setOnline((value) => !value)}>
            <Text style={[styles.connection, !online && styles.offline]}>
              {online ? "● Online" : "● Offline"}
            </Text>
          </Pressable>
        </View>
        {screen === "today" ? (
          <>
            <View style={styles.summary}>
              <View>
                <Text style={styles.stat}>{today.length}</Text>
                <Text style={styles.muted}>visits today</Text>
              </View>
              <View>
                <Text style={styles.stat}>
                  {today.filter((v) => v.syncStatus !== "synced").length}
                </Text>
                <Text style={styles.muted}>waiting to sync</Text>
              </View>
            </View>
            <FlatList
              data={today}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <VisitCard visit={item} />}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={refresh}
                  tintColor="#173b36"
                  colors={["#173b36"]}
                />
              }
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.star}>✦</Text>
                  <Text style={styles.emptyTitle}>No visits yet</Text>
                  <Text style={styles.muted}>
                    Capture your first shop visit. It will stay on your phone
                    even without signal.
                  </Text>
                </View>
              }
              ListFooterComponent={
                <Button
                  title="＋  Log a visit"
                  onPress={() => setScreen("form")}
                />
              }
            />
          </>
        ) : (
          <VisitForm cancel={() => setScreen("today")} onSave={save} />
        )}
        <View style={styles.nav}>
          <Nav
            title="Today"
            icon="▦"
            active={screen === "today"}
            onPress={() => setScreen("today")}
          />
          <Nav
            title="New visit"
            icon="＋"
            active={screen === "form"}
            onPress={() => setScreen("form")}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
function VisitCard({ visit }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View>
          <Text style={styles.shop}>{visit.shopName}</Text>
          <Text style={styles.muted}>{formatTime(visit.createdAt)}</Text>
        </View>
        <Text
          style={[
            styles.status,
            visit.syncStatus === "synced" ? styles.synced : styles.pending,
          ]}
        >
          {visit.syncStatus === "synced"
            ? "✓ Synced"
            : visit.syncStatus === "failed"
              ? "↻ Retry needed"
              : "◷ Waiting"}
        </Text>
      </View>
      <Text style={styles.outcome}>{visit.outcome}</Text>
      {visit.note ? <Text style={styles.note}>“{visit.note}”</Text> : null}
    </View>
  );
}
function VisitForm({ cancel, onSave }) {
  const [shopName, setShopName] = useState(""),
    [outcome, setOutcome] = useState("Order placed"),
    [note, setNote] = useState("");
  return (
    <KeyboardAvoidingView
      style={styles.formKeyboard}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Field label="Shop name">
          <TextInput
            style={styles.input}
            value={shopName}
            onChangeText={setShopName}
            placeholder="e.g. Suresh General Store"
          />
        </Field>
        <Field label="Outcome">
          <TextInput
            style={styles.input}
            value={outcome}
            onChangeText={setOutcome}
          />
        </Field>
        <Field label="Note  (optional)">
          <TextInput
            style={[styles.input, styles.textarea]}
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Anything worth remembering?"
          />
        </Field>
        <View style={styles.tip}>
          <Text style={styles.tipTitle}>Works offline</Text>
          <Text style={styles.tipText}>
            Saved on your phone first, then synced when connected.
          </Text>
        </View>
        <Button
          title="Save visit"
          disabled={!shopName.trim()}
          onPress={() =>
            onSave({ shopName: shopName.trim(), outcome, note: note.trim() })
          }
        />
        <Pressable onPress={cancel} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
function Field({ label, children }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}
function Button({ title, onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}
function Nav({ title, icon, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.navItem}>
      <Text style={[styles.navIcon, active && styles.navActive]}>{icon}</Text>
      <Text style={[styles.navText, active && styles.navActive]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f5f3ed" },
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  shell: { flex: 1, padding: 28, paddingBottom: 78 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: "700",
    color: "#71817b",
    marginBottom: 6,
  },
  title: { fontSize: 34, fontWeight: "700", color: "#173b36" },
  connection: { fontSize: 12, color: "#4a8068", marginTop: 8 },
  offline: { color: "#bf7651" },
  summary: {
    flexDirection: "row",
    gap: 45,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#d9ddd5",
    paddingVertical: 16,
    marginBottom: 18,
  },
  stat: { fontSize: 27, fontWeight: "700", color: "#173b36" },
  muted: { fontSize: 12, color: "#71817b", lineHeight: 18 },
  listContent: { paddingBottom: 20 },
  card: {
    backgroundColor: "#fffefa",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e5e4dc",
    padding: 16,
    marginBottom: 11,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between" },
  shop: { fontSize: 17, fontWeight: "700", color: "#173b36", marginBottom: 3 },
  status: { fontSize: 11 },
  synced: { color: "#34805d" },
  pending: { color: "#bf7651" },
  outcome: {
    alignSelf: "flex-start",
    color: "#28725a",
    backgroundColor: "#e7f2eb",
    padding: 6,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 13,
  },
  note: {
    borderLeftWidth: 2,
    borderLeftColor: "#d5ded4",
    paddingLeft: 9,
    marginTop: 12,
    color: "#667770",
    fontStyle: "italic",
    fontSize: 12,
  },
  empty: { alignItems: "center", padding: 52 },
  star: { fontSize: 40, color: "#d19a65" },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#173b36",
    marginVertical: 10,
  },
  button: {
    backgroundColor: "#173b36",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.45 },
  form: { gap: 20, paddingBottom: 20 },
  formKeyboard: { flex: 1 },
  label: { fontSize: 13, fontWeight: "700", color: "#173b36", marginBottom: 7 },
  input: {
    backgroundColor: "#fffefa",
    borderWidth: 1,
    borderColor: "#d9ddd5",
    borderRadius: 9,
    padding: 13,
    fontSize: 15,
    color: "#173b36",
  },
  textarea: { minHeight: 100, textAlignVertical: "top" },
  tip: { backgroundColor: "#eaf2eb", padding: 14, borderRadius: 10 },
  tipTitle: { fontWeight: "700", color: "#28725a" },
  tipText: { fontSize: 12, color: "#557166", marginTop: 3 },
  cancel: { alignItems: "center", padding: 10 },
  cancelText: { color: "#71817b" },
  nav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 65,
    backgroundColor: "#fffefa",
    borderTopWidth: 1,
    borderTopColor: "#e5e4dc",
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 8,
  },
  navItem: { alignItems: "center" },
  navIcon: { fontSize: 22, color: "#89958f" },
  navText: { fontSize: 11, color: "#89958f" },
  navActive: { color: "#173b36", fontWeight: "700" },
});
