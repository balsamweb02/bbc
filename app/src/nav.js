import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';
import { useApp } from './store';
import { Splash, Login, Register, Pending, Rejected, Suspended, Expired } from './screens/Auth';
import { MemberHome, AdminHome } from './screens/Home';
import { Directory, Catalogue, Profile, EditProfile, MyCatalogue } from './screens/Directory';
import { Community, GroupInfo } from './screens/Community';
import { Events, EventDetail, Learning, Resource, Announcements, Notifications } from './screens/Events';
import { Me, Settings, Plan } from './screens/Account';
import { Approvals, AMembers, CreateMember, Content, ContentForm, Payments, AdminSettings } from './screens/Admin';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const stackOpts = { headerStyle: { backgroundColor: C.navy }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' }, contentStyle: { backgroundColor: C.bg } };

const Bell = ({ navigation }) => {
  const app = useApp(); const n = app.unread();
  return (
    <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={{ padding: 6, marginRight: 4 }}>
      <Ionicons name="notifications-outline" size={24} color="#fff" />
      {n ? <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{n}</Text></View> : null}
    </TouchableOpacity>
  );
};

const tabOpts = (icons) => ({ navigation, route }) => ({
  ...stackOpts, headerRight: () => <Bell navigation={navigation} />,
  tabBarHideOnKeyboard: true, tabBarActiveTintColor: C.navy, tabBarInactiveTintColor: C.mut,
  tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line },
  tabBarIcon: ({ color, focused }) => <Ionicons name={icons[route.name] + (focused ? '' : '-outline')} size={23} color={color} />,
});

function MemberTabs() {
  const app = useApp();
  return (
    <Tab.Navigator screenOptions={tabOpts({ Home: 'home', Community: 'chatbubbles', Members: 'people', Events: 'calendar', Me: 'person' })}>
      <Tab.Screen name="Home" component={MemberHome} options={{ title: 'BBC App', headerTitleAlign: 'left' }} />
      <Tab.Screen name="Community" component={Community} options={{ headerShown: false }} />
      <Tab.Screen name="Members" component={Directory} options={{ title: 'Directory' }} />
      <Tab.Screen name="Events" component={Events} options={{ title: 'Official events' }} />
      <Tab.Screen name="Me" component={Me} options={{ title: 'My profile', tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  const app = useApp(); const pc = app.pendingCount();
  return (
    <Tab.Navigator screenOptions={tabOpts({ AHome: 'home', Approvals: 'checkmark-circle', Community: 'chatbubbles', AMembers: 'people', Content: 'document-text' })}>
      <Tab.Screen name="AHome" component={AdminHome} options={{ title: 'BBC Admin', tabBarLabel: 'Home' }} />
      <Tab.Screen name="Approvals" component={Approvals} options={{ tabBarBadge: pc || undefined, tabBarBadgeStyle: { backgroundColor: C.acc } }} />
      <Tab.Screen name="Community" component={Community} options={{ headerShown: false }} />
      <Tab.Screen name="AMembers" component={AMembers} options={{ title: 'Members', tabBarLabel: 'Members' }} />
      <Tab.Screen name="Content" component={Content} options={{ title: 'Content', tabBarLabel: 'Updates' }} initialParams={{ k: 'anns' }} />
    </Tab.Navigator>
  );
}

const shared = (
  <>
    <Stack.Screen name="Profile" component={Profile} options={{ title: 'Business profile' }} />
    <Stack.Screen name="Event" component={EventDetail} options={{ title: 'Event details' }} />
    <Stack.Screen name="Notifications" component={Notifications} />
    <Stack.Screen name="GroupInfo" component={GroupInfo} options={{ title: 'Group info' }} />
    <Stack.Screen name="Announcements" component={Announcements} />
    <Stack.Screen name="Learning" component={Learning} />
    <Stack.Screen name="Resource" component={Resource} />
  </>
);

export default function Root() {
  const app = useApp(); const m = app.me;
  let body;
  if (!m) {
    body = (
      <Stack.Navigator screenOptions={stackOpts}>
        <Stack.Screen name="Splash" component={Splash} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={Register} options={{ title: 'Create your account' }} />
      </Stack.Navigator>
    );
  } else if (m.status !== 'approved') {
    const S = { pending: Pending, rejected: Rejected, suspended: Suspended, expired: Expired }[m.status] || Pending;
    body = <Stack.Navigator screenOptions={{ headerShown: false }}><Stack.Screen name="Status" component={S} /></Stack.Navigator>;
  } else if (app.isAdmin) {
    body = (
      <Stack.Navigator screenOptions={stackOpts}>
        <Stack.Screen name="Tabs" component={AdminTabs} options={{ headerShown: false }} />
        {shared}
        <Stack.Screen name="CreateMember" component={CreateMember} options={{ title: 'Create member' }} />
        <Stack.Screen name="ContentForm" component={ContentForm} options={{ title: 'Edit content' }} />
        <Stack.Screen name="Payments" component={Payments} />
        <Stack.Screen name="AdminSettings" component={AdminSettings} options={{ title: 'Settings' }} />
        <Stack.Screen name="Me" component={Me} options={{ title: 'My profile' }} />
      </Stack.Navigator>
    );
  } else {
    body = (
      <Stack.Navigator screenOptions={stackOpts}>
        <Stack.Screen name="Tabs" component={MemberTabs} options={{ headerShown: false }} />
        {shared}
        <Stack.Screen name="Catalogue" component={Catalogue} options={{ title: 'Business catalogue' }} />
        <Stack.Screen name="EditProfile" component={EditProfile} options={{ title: 'Edit profile' }} />
        <Stack.Screen name="MyCatalogue" component={MyCatalogue} options={{ title: 'My catalogue' }} />
        <Stack.Screen name="Settings" component={Settings} options={{ title: 'Settings & privacy' }} />
        <Stack.Screen name="Plan" component={Plan} options={{ title: 'My membership' }} />
      </Stack.Navigator>
    );
  }
  // key resets navigation when the role / status changes (login, logout, approval, expiry)
  return <NavigationContainer key={m ? m.id + m.status : 'out'}>{body}</NavigationContainer>;
}
