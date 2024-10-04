import React from 'react';
import { Link } from 'react-router-dom';
import {
  Divider, List, ListItem, ListItemText, Typography
} from '@mui/material';
import './userList.css';
import fetchModel from '../../lib/fetchModelData'; 

class UserList extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [] // Initialize with an empty array
    };
  }

  componentDidMount() {
    fetchModel('/user/list')
      .then((response) => {
        this.setState({ users: response.data });
      })
      .catch((error) => {
        console.error('Error fetching user list:', error);
      });
  }

  render() {
    return (
      <div className="sidebar">
        <Typography variant="h6">User List</Typography>
        <List component="nav">
          {this.state.users.map((user) => (
            <div key={user._id}>
              <ListItem button component={Link} to={`/users/${user._id}`}>
                <ListItemText
                  primary={`${user.first_name} ${user.last_name}`}
                />
              </ListItem>
              <Divider />
            </div>
          ))}
        </List>
      </div>
    );
  }
}

export default UserList;
