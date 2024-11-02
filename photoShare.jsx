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
      isLoggedIn: false,
      user: null,
    };
  }

  componentDidMount() {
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
  }

  handleLoginSuccess = (user) => {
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

    return (
      <HashRouter>
        <div>
          <Grid container spacing={8}>
            <Grid item xs={12}>
              <TopBar isLoggedIn={isLoggedIn} user={user} onLogout={this.handleLogout} />
            </Grid>
            <div className="main-topbar-buffer" />
            <Grid item sm={3}>
              <Paper className="main-grid-item">
                {isLoggedIn && <UserList />}
              </Paper>
            </Grid>
            <Grid item sm={9}>
              <Paper className="main-grid-item">
                <Switch>
                  {isLoggedIn ? (
                    <>
                      <PrivateRoute path="/users/:userId" component={UserDetail} user={user} />
                      <PrivateRoute path="/photos/:userId" component={UserPhotos} user={user} />
                      <Redirect exact from="/" to="/users" />
                    </>
                  ) : (
                    <>
                      <Route 
                        path="/login" 
                        render={() => <LoginRegister onLoginSuccess={this.handleLoginSuccess} />} 
                      />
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

// PrivateRoute component for authenticated routes
const PrivateRoute = ({ component: Component, user, ...rest }) => (
  <Route
    {...rest}
    render={(props) =>
      user ? (
        <Component {...props} />
      ) : (
        <Redirect to="/login" />
      )
    }
  />
);

ReactDOM.render(<PhotoShare />, document.getElementById('photoshareapp'));
