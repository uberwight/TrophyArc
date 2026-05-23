// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title TrophyArc — Personal on-chain achievement tracker
contract TrophyArc {
    struct Trophy {
        string title;
        string description;
        string emoji;
        uint256 achievedAt;
    }

    mapping(address => Trophy[]) public trophies;
    uint256 public totalTrophies;

    struct FeedEntry { address owner; string title; string emoji; uint256 timestamp; }
    FeedEntry[] private feed;

    event TrophyAdded(address indexed owner, string title, string emoji);

    function addTrophy(string calldata title, string calldata description, string calldata emoji) external {
        require(bytes(title).length > 0, "Title required");
        trophies[msg.sender].push(Trophy(title, description, emoji, block.timestamp));
        feed.push(FeedEntry(msg.sender, title, emoji, block.timestamp));
        totalTrophies++;
        emit TrophyAdded(msg.sender, title, emoji);
    }

    function getTrophies(address owner) external view returns (Trophy[] memory) {
        return trophies[owner];
    }

    function getTrophyCount(address owner) external view returns (uint256) {
        return trophies[owner].length;
    }

    function getFeed(uint256 count) external view returns (FeedEntry[] memory) {
        uint256 len = feed.length;
        uint256 n = count > len ? len : count;
        FeedEntry[] memory result = new FeedEntry[](n);
        for (uint256 i = 0; i < n; i++) result[i] = feed[len - 1 - i];
        return result;
    }
}
