import React from 'react';
import { Link } from 'react-router-dom';
import { Typography, Button } from '@mui/material';
import './userDetail.css';
class UserDetail extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      user: {}
    };
  }

  componentDidMount() {
    this.loadUser();
  }

  componentDidUpdate(prevProps) {
    const { userId } = this.props.match.params;
    if (prevProps.match.params.userId !== userId) {
      this.loadUser();
    }
  }

  loadUser() {
    const userId = this.props.match.params.userId;
    const user = window.models.userModel(userId);
    this.setState({ user });
  }

  render() {
    const { user } = this.state;

    return (
      <div>
        <Typography variant="h4">
          {user.first_name} {user.last_name}
        </Typography>
        <Typography variant="body1">
          <strong>Location:</strong> {user.location}
        </Typography>
        <Typography variant="body1">
          <strong>Occupation:</strong> {user.occupation}
        </Typography>
        <Typography variant="body1">
          <strong>Description:</strong> {user.description}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          component={Link}
          to={`/photos/${user._id}`}
        >
          View Photos
        </Button>
      </div>
    );
  }
}

export default UserDetail;
