import React from 'react';
import ReactDOM from 'react-dom';
import { HashRouter, Route, Switch, Redirect } from 'react-router-dom';
import { Grid, Paper } from '@mui/material';
import './styles/main.css';

import TopBar from './components/topBar/TopBar.jsx';
import UserDetail from './components/userDetail/userDetail.jsx';
import UserList from './components/userList/userList.jsx';
import UserPhotos from './components/userPhotos/userPhotos.jsx';
import LoginRegister from './components/LoginRegister/LoginRegister.jsx';

class PhotoShare extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoggedIn: null, // null indicates authentication status is still loading
      user: null,
    };
  }

  componentDidMount() {
    // Check if the user is authenticated and restore state from the session
    this.checkAuthentication();
  }

  checkAuthentication = () => {
    fetch("http://localhost:3000/auth/check", { credentials: "include" })
      .then(response => {
        if (response.status === 200) {
          return response.json();
        }
        throw new Error("Not authenticated");
      })
      .then(data => {
        this.setState({ isLoggedIn: true, user: data.user });
      })
      .catch(() => {
        this.setState({ isLoggedIn: false, user: null });
      });
  };

  handleLoginSuccess = (user) => {
    this.setState({
      isLoggedIn: true,
      user: user,
    });
  };

  handleRegisterSuccess = (user) => {
    this.setState({
      isLoggedIn: true,
      user: user,
    });
  };

  handleLogout = () => {
    this.setState({
      isLoggedIn: false,
      user: null,
    });
  };

  render() {
    const { isLoggedIn, user } = this.state;

    // Show a loading state while authentication is still being verified
    if (isLoggedIn === null) {
      return <div>Loading...</div>;
    }

    return (
      <HashRouter>
        <div>
          <Grid container spacing={8}>
            <Grid item xs={12}>
              {/* Pass user authentication state and logout handler to TopBar */}
              <TopBar isLoggedIn={isLoggedIn} user={user} onLogout={this.handleLogout} />
            </Grid>
            <div className="main-topbar-buffer" />
            <Grid item sm={3}>
              <Paper className="main-grid-item">
                {/* Show UserList only when logged in */}
                {isLoggedIn && <UserList />}
              </Paper>
            </Grid>
            <Grid item sm={9}>
              <Paper className="main-grid-item">
                <Switch>
                  {isLoggedIn ? (
                    <>
                      {/* Route to UserDetail */}
                      <Route path="/users/:userId" component={UserDetail} />
                      
                      {/* Route to UserPhotos with query parameter support */}
                      <Route path="/photos/:userId" component={UserPhotos} />

                      {/* Route to UserList */}
                      <Route path="/users" component={UserList} />

                      {/* Redirect root path to /users */}
                      <Redirect exact from="/" to="/users" />
                    </>
                  ) : (
                    <>
                      {/* Route for Login/Register */}
                      <Route
                        path="/login"
                        render={() => (
                          <LoginRegister
                            onLoginSuccess={this.handleLoginSuccess}
                            onRegisterSuccess={this.handleRegisterSuccess}
                          />
                        )}
                      />
                      
                      {/* Redirect unauthenticated users to login */}
                      <Redirect to="/login" />
                    </>
                  )}
                </Switch>
              </Paper>
            </Grid>
          </Grid>
        </div>
      </HashRouter>
    );
  }
}

ReactDOM.render(<PhotoShare />, document.getElementById('photoshareapp'));
