import React from 'react';
import { List, ListItemButton, ListItemText, Typography, Avatar } from '@mui/material';
import axios from 'axios';
import './userList.css';

class UserList extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [], // List of users
      selectedUserId: null, // Selected user for highlighting
      activities: {}, // Mapping of user ID to latest activity
    };
  }

  componentDidMount() {
    this.loadUserList();
    this.loadUserActivities();
    this.activityInterval = setInterval(this.loadUserActivities, 10000); // Fetch activities every 10 seconds
  }

  componentWillUnmount() {
    clearInterval(this.activityInterval);
  }

  // Fetch the user list
  loadUserList = () => {
    axios.get('/user/list')
      .then((response) => {
        this.setState({ users: response.data });
      })
      .catch((error) => {
        console.error('Error fetching user list:', error);
      });
  };

  // Fetch the latest activities
  loadUserActivities = () => {
    axios.get('/user/activities')
      .then((response) => {
        const activities = {};
        response.data.forEach((activity) => {
          activities[activity.user_id] = activity; // Map user ID to their latest activity
        });
        this.setState({ activities });
      })
      .catch((error) => {
        console.error('Error fetching activities:', error);
      });
  };

  // Render activity based on type
  // Render activity based on type
static renderActivity(activity) {
  if (!activity) return "No recent activity";

  const { activity_type, date_time, file_name } = activity;
  const date = new Date(date_time).toLocaleDateString();

  switch (activity_type) {
    case 'photo upload':
      return (
        <div className="activity">
          <Avatar
            src={file_name ? `/images/${file_name}` : null} // Use file_name for the photo
            alt="Uploaded Photo"
            className="activity-thumbnail"
          />
          <span>Posted a photo on {date}</span>
        </div>
      );
    case 'comment':
      return <span>Commented on a photo on {date}</span>;
    case 'register':
      return <span>Registered on {date}</span>;
    case 'login':
      return <span>Logged in on {date}</span>;
    case 'logout':
      return <span>Logged out on {date}</span>;
    default:
      return "No recent activity";
  }
}


  render() {
    const { users, selectedUserId, activities } = this.state;

    return (
      <div className="sidebar">
        <Typography variant="h6" className="user-list-title">User List</Typography>
        <List component="nav">
          {users.map((user) => (
            <ListItemButton
              key={user._id}
              selected={selectedUserId === user._id}
              component="a"
              href={`#/users/${user._id}`}
              divider
              className="user-list-item"
            >
              <ListItemText
  primary={`${user.first_name} ${user.last_name}`}
  secondary={UserList.renderActivity(activities[user._id])}
/>

            </ListItemButton>
          ))}
        </List>
      </div>
    );
  }
}

export default UserList;
