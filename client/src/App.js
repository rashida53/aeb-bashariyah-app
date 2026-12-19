import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './utils/PrivateRoute';
import {
  ApolloClient,
  ApolloProvider,
  InMemoryCache,
  createHttpLink,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import './App.css';

const Login = lazy(() => import('./pages/user/components/Login'));
const Reset = lazy(() => import('./pages/user/components/Reset'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const Its = lazy(() => import('./pages/its/Its'));
const Assign = lazy(() => import('./pages/assign/Assign'));

const httpLink = createHttpLink({
  uri: '/graphql',
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('id_token');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  };
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
});

function App() {
  return (
    <ApolloProvider client={client}>
      <Router>
        <Suspense fallback={<div className="pageContainer"><p>Loading...</p></div>}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/reset" element={<Reset />} />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <Profile />
              </PrivateRoute>
            }
          />
          <Route
            path="/photo"
            element={
              <PrivateRoute>
                <Its />
              </PrivateRoute>
            }
          />
          <Route
            path="/assign"
            element={
              <PrivateRoute requiredRole="HR_ADMIN">
                <Assign />
              </PrivateRoute>
            }
          />
          <Route path="/its" element={<Navigate to="/photo" replace />} />
          <Route path="*" element={<Navigate to="/profile" />} />
        </Routes>
        </Suspense>
      </Router>
    </ApolloProvider>
  );
}

export default App;
