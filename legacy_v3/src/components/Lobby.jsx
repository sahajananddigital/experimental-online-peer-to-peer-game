import React, { useState } from 'react';

function Lobby({ myId, onCreate, onJoin }) {
    const [joinId, setJoinId] = useState('');

    return (
        <div className="lobby-screen active">
            <h1 className="neon-title">NEON TAG <span style={{ fontSize: '0.5em' }}>v3 (React)</span></h1>
            <div className="panel">
                <div className="status">My ID: {myId || 'Connecting...'}</div>
                <div className="input-group">
                    <button
                        className="btn primary"
                        onClick={onCreate}
                        disabled={!myId}
                    >
                        Create Room
                    </button>
                </div>
                <div className="divider">OR</div>
                <div className="input-group">
                    <input
                        type="text"
                        placeholder="Enter Room ID"
                        value={joinId}
                        onChange={(e) => setJoinId(e.target.value)}
                    />
                    <button
                        className="btn secondary"
                        onClick={() => onJoin(joinId)}
                        disabled={!myId || !joinId}
                    >
                        Join Room
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Lobby;
