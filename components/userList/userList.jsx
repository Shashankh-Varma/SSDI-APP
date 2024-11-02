import React from 'react';
import { List, ListItemButton, ListItemText, Typography } from '@mui/material';
import './userList.css';
import axios from 'axios';

class UserList extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [],
      selectedUserId: null
    };
  }

  componentDidMount() {
    this.loadUserList();
  }

  componentDidUpdate(prevProps) {
    const newUserId = this.props.match?.params.userId;
    if (prevProps.match?.params.userId !== newUserId) {
      this.setState({ selectedUserId: newUserId });
    }
  }

  loadUserList = () => {
    axios.get('/user/list')
      .then((response) => {
        this.setState({ users: response.data });
      })
      .catch((error) => {
        console.error('Error fetching user list:', error);
      });
  }

  render() {
    const { users, selectedUserId } = this.state;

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
              <ListItemText primary={`${user.first_name} ${user.last_name}`} />
            </ListItemButton>
          ))}
        </List>
      </div>
    );
  }
}

export default UserList;
