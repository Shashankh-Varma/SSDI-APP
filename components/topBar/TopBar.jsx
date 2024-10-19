import React from 'react';
import { AppBar, Toolbar, Typography } from '@mui/material';
import { withRouter } from 'react-router-dom';
import axios from 'axios';  // Import axios for HTTP requests
import './TopBar.css';

class TopBar extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      isPhotoView: false,
      version: '', 
    };
  }

  componentDidMount() {
    this.updateContext();
    this.fetchVersionNumber();
  }

  componentDidUpdate(prevProps) {
    const { location } = this.props;
    if (location !== prevProps.location) {
      this.updateContext();
    }
  }

  updateContext() {
    const path = this.props.location.pathname;
    let userId;

    if (path.startsWith('/users/')) {
      userId = path.split('/')[2];
    } else if (path.startsWith('/photos/')) {
      userId = path.split('/')[2];
    }

    if (userId) {
      axios.get(`/user/${userId}`)
        .then((response) => {
          this.setState({ user: response.data, isPhotoView: path.startsWith('/photos/') });
        })
        .catch((error) => {
          console.error('Error fetching user data:', error);
          this.setState({ user: null });
        });
    } else {
      this.setState({ user: null, isPhotoView: false });
    }
  }

  fetchVersionNumber() {
    axios.get('/test/info')
      .then((response) => {
        console.log(response.data); // Log the response data for debugging
        const version = response.data.version; // Ensure __v exists in the response
        this.setState({ version });
      })
      .catch((error) => {
        console.error('Error fetching version number:', error);
      });
  }

  render() {
    const { user, isPhotoView, version } = this.state;
    console.log('Current Version:', version); // Log the version when rendering
    const displayText = user
      ? `${isPhotoView ? 'Photos of' : 'Details of'} ${user.first_name} ${user.last_name}`
      : 'Photo Sharing App';

    return (
      <AppBar className="topbar-appBar" position="fixed">
        <Toolbar className="topbar-toolbar">
          <Typography variant="h6" className="topbar-title" style={{ flexGrow: 1, textAlign: 'left' }}>
            G8 - Project 5 Photo App
          </Typography>
          <Typography variant="h6" className="topbar-content">
            {displayText}
          </Typography>
          <Typography variant="body1" className="topbar-version" style={{ marginLeft: '20px' }}>
            Version: {version}
          </Typography>
        </Toolbar>
      </AppBar>
    );
  }
}

export default withRouter(TopBar);
